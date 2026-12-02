import "server-only";
import { getAllMeetingsAndCommittees } from "./get-all-meetings";

/** 本会議・委員会の議事録（記録）が1件でもあるか */
export async function hasPublishedMeetings(): Promise<boolean> {
  const { plenaryMeetings, allCommitteeMeetings } =
    await getAllMeetingsAndCommittees();
  return plenaryMeetings.length > 0 || allCommitteeMeetings.length > 0;
}
