import type { ObjectId } from 'mongodb';

export type ClassLevel =
  | 'primary'
  | 'secondary'
  | 'higher_secondary'
  | 'competitive_exam';

export type ClassStatus = 'active' | 'inactive';

export type ClassDocument = {
  _id: ObjectId;
  name: string;
  code: string;
  level: ClassLevel;
  status: ClassStatus;
};
