import type { Metadata } from "next";
import { NOTICE_TEXT } from "../../../lib/noticeText";
import { NoticeViews } from "./NoticeViews";
import "./notices.css";

export const metadata: Metadata = { title: NOTICE_TEXT.en.title };

export default function NoticesPage() {
  return <NoticeViews />;
}
