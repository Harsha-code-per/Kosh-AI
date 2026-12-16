"""Signed-in workspace document API."""
import json
from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from pydantic import BaseModel
from starlette.exceptions import HTTPException as StarletteHTTPException

from .workspace_store import DOC_LIMIT

Kind = Literal["import_run", "notice", "cash_scenario", "msme_invoice"]
DocId = Annotated[str, Path(pattern=r"^[A-Za-z0-9._:-]{1,64}$")]
MAX_BYTES = 2_097_152


class DocumentIn(BaseModel):
    data: dict


class WorkspaceRoute(APIRoute):
    def get_route_handler(self):
        handle = super().get_route_handler()

        async def sanitized(request):
            try:
                return await handle(request)
            except RequestValidationError as exc:
                details = [{"loc": error["loc"], "type": error["type"]} for error in exc.errors()]
                return JSONResponse({"detail": details}, status_code=422)
            except StarletteHTTPException as exc:
                if exc.status_code != 400:
                    raise
                return JSONResponse({"detail": "Invalid request body"}, status_code=422)

        return sanitized


def mount(app, *, workspace, need):
    router = APIRouter(prefix="/api/v1/workspace", tags=["workspace"], route_class=WorkspaceRoute)
    writer = Depends(need("OWNER", "CA", "CLERK"))

    @router.get("/notice-summary")
    def notice_summary(c: dict = Depends(need("OWNER"))):
        doc = workspace.get(c["tenant_id"], "notice", "tracker")
        items = doc["data"].get("items") if doc else None
        visible = []
        for row in items if isinstance(items, list) else []:
            if not isinstance(row, dict) or type(row.get("id")) is not int or not isinstance(row.get("type"), str):
                continue
            notice_type = row["type"]
            if notice_type not in ("ASMT-10", "DRC-01", "DRC-01A", "DRC-01B", "DRC-01C", "REG-03",
                                   "GSTR-3A", "ADT-01", "RFD-08", "CMP-05", "unknown"):
                continue
            progress = row.get("progress")
            due_date = row.get("dueDate")
            try:
                due_date = date.fromisoformat(due_date).isoformat()
            except (TypeError, ValueError):
                due_date = None
            visible.append({"id": row["id"], "type": notice_type,
                            "dueDate": due_date,
                            "progress": progress if progress in ("reviewing", "drafting", "replied") else "tracked"})
        return {"items": visible}

    def require_notice_staff(kind: Kind, c: dict):
        if kind == "notice" and c["role"] == "OWNER":
            raise HTTPException(403, "Notice workspace is read-only for owners")

    @router.get("/{kind}")
    def listing(kind: Kind, c: dict = writer):
        require_notice_staff(kind, c)
        return {"docs": workspace.list(c["tenant_id"], kind)}

    @router.get("/{kind}/{doc_id}")
    def get(kind: Kind, doc_id: DocId, c: dict = writer):
        require_notice_staff(kind, c)
        doc = workspace.get(c["tenant_id"], kind, doc_id)
        if doc is None:
            raise HTTPException(404, "Workspace document not found")
        return JSONResponse(doc)

    @router.put("/{kind}/{doc_id}")
    def save(kind: Kind, doc_id: DocId, body: DocumentIn, c: dict = writer):
        require_notice_staff(kind, c)
        try:
            payload = json.dumps(body.data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode("utf-8")
        except (ValueError, RecursionError):
            raise HTTPException(422, "Invalid workspace data") from None
        if len(payload) > MAX_BYTES:
            raise HTTPException(413, "Workspace data exceeds 2 MiB")
        # JSONB cannot store U+0000. Remove escaped backslashes before checking for it.
        if b"\\u0000" in payload.replace(b"\\\\", b""):
            raise HTTPException(422, "Invalid workspace data")
        saved = workspace.save(c["tenant_id"], kind, doc_id, payload, c["role"], c.get("name"))
        if saved is None:
            raise HTTPException(409, f"Workspace document limit of {DOC_LIMIT} reached for this kind")
        return saved

    @router.delete("/{kind}/{doc_id}", status_code=204)
    def delete(kind: Kind, doc_id: DocId, c: dict = writer):
        require_notice_staff(kind, c)
        workspace.delete(c["tenant_id"], kind, doc_id, c["role"])
        return Response(status_code=204)

    app.include_router(router)
