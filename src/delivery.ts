export const maxEvidenceBytes=20*1024*1024;
export const evidenceExtensions='.jpg,.jpeg,.png,.mp4,.pdf';

export function canSubmitDeliverable(status:string){
 return status==='pending'||status==='changes_requested';
}

export interface DeliverableSubmission {
 id:string;
 author_name:string;
 created_at:string;
 evidence_url:string;
 filename:string|null;
 note:string;
 review_status:'approved'|'changes_requested'|null;
 review_note:string;
 reviewed_at:string|null;
 reviewer_name:string|null;
}

export interface DeliveryTask {
 id:string;
 title:string;
 due:string;
 status:string;
 evidence_url?:string;
 submissions?:DeliverableSubmission[];
}
