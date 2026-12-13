import Image from "next/image";

export default function Home() {
  return (
    <div>
        <a href="/calendar">캘린더 이동</a><br/>
        <a href="/items">일정 목록 이동</a><br/>
        <a href="/items/new">일정 등록 이동</a><br/>
        <a href="/items/1/edit">일정 수정 이동</a><br/>
    </div>
  );
}
