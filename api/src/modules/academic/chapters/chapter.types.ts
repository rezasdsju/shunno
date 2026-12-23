import { ObjectId } from "mongodb";

export interface IChapter {
  _id?: ObjectId;
  name: string;
  code: string;

  classId: ObjectId;
  className: string;
  classCode: string;

  subjectId: ObjectId;
  subjectName: string;
  subjectCode: string;

  status: "active" | "inactive";
}