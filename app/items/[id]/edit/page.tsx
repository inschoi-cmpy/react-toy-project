import { Suspense } from 'react';
import ItemForm from "../../../components/ItemForm/ItemForm";
import PageHeader from "../../../components/PageHeader/PageHeader";

export default function ItemFormPage() {
  return (
    <>
      <PageHeader
        buttonFlag={true}
        backConfirm={{title:'저장하지 않고 나가기', description:'변경한 내용이 저장되지 않아요.'}}>
          일정 수정
      </PageHeader>
      <Suspense>
        <ItemForm mode='edit'/>
      </Suspense>
    </>
  );
}