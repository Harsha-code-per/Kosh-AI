"""Signed-in workspace document API."""
import json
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

    @router.get("/{kind}")
    def listing(kind: Kind, c: dict = writer):
        return {"docs": workspace.list(c["tenant_id"], kind)}

    @router.get("/{kind}/{doc_id}")
    def get(kind: Kind, doc_id: DocId, c: dict = writer):
        doc = workspace.get(c["tenant_id"], kind, doc_id)
        if doc is None:
            raise HTTPException(404, "Workspace document not found")
        return JSONResponse(doc)

    @router.put("/{kind}/{doc_id}")
    def save(kind: Kind, doc_id: DocId, body: DocumentIn, c: dict = writer):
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
        workspace.delete(c["tenant_id"], kind, doc_id, c["role"])
        return Response(status_code=204)

    app.include_router(router)
