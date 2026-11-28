export type FileStatus='queued'|'uploading'|'indexing'|'ready'|'failed';
export interface UploadedPdf { id:string; file:File; status:FileStatus; progress:number; chunksCreated?:number; error?:string }
export interface RagSource { id?:string; metadata?:{source?:string;page?:number|string;[key:string]:unknown}; excerpt?:string; content?:string; text?:string }
export interface AskResponse { question?:string; answer?:string; sources?:RagSource[] }
export interface ChatMessage { id:string; role:'user'|'assistant'; content:string; sources?:RagSource[]; noAnswer?:boolean }
