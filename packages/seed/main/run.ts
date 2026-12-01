import { createAdminClient, clearAllData } from "../shared/helper";
import {
  bills,
  committees,
  councilSessions,
  createBillContents,
  createBillsTags,
  createBillsWithRelations,
  createFactionStances,
  createInterviewConfig,
  createInterviewQuestions,
  factions,
  politicians,
  tags,
} from "./data";

type Client = ReturnType<typeof createAdminClient>;

function fail(label: string, message: string): never {
  throw new Error(`Failed to insert ${label}: ${message}`);
}

async function insertRows<T extends object>(
  label: string,
  result: PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const { data, error } = await result;
  if (error) fail(label, error.message);
  if (!data) fail(label, "no rows were returned");
  console.log(`✅ Inserted ${data.length} ${label}`);
  return data;
}

async function seedDatabase() {
  const supabase: Client = createAdminClient();
  console.log("🌱 Starting database seeding...");

  try {
    await clearAllData(supabase);

    const insertedTags = await insertRows(
      "tags",
      supabase.from("tags").insert(tags).select("id, label")
    );
    const insertedSessions = await insertRows(
      "council sessions",
      supabase.from("council_sessions").insert(councilSessions).select("id")
    );
    const insertedCommittees = await insertRows(
      "committees",
      supabase.from("committees").insert(committees).select("id")
    );
    const insertedFactions = await insertRows(
      "factions",
      supabase.from("factions").insert(factions).select("id, name")
    );

    await insertRows(
      "politicians",
      supabase
        .from("politicians")
        .insert(
          politicians.map((politician, index) => ({
            ...politician,
            seat_number: index + 1,
            is_published: true,
            data_verified_at: new Date().toISOString(),
            faction_id: insertedFactions[index % insertedFactions.length].id,
          }))
        )
        .select("id")
    );

    const insertedBills = await insertRows(
      "bills",
      supabase
        .from("bills")
        .insert(
          createBillsWithRelations(
            insertedSessions.map((session) => session.id),
            insertedCommittees.map((committee) => committee.id)
          )
        )
        .select("id, name")
    );
    // bills.name は一意ではないが、シードでは挿入順に対応させる
    const orderedBills = bills.map(
      (bill) => insertedBills.find((inserted) => inserted.name === bill.name)!
    );

    await insertRows(
      "bill contents",
      supabase
        .from("bill_contents")
        .insert(createBillContents(orderedBills))
        .select("id")
    );
    await insertRows(
      "bill-tag relations",
      supabase
        .from("bills_tags")
        .insert(createBillsTags(orderedBills, insertedTags))
        .select("bill_id")
    );

    const sampleFaction = insertedFactions[0];
    if (sampleFaction) {
      await insertRows(
        "faction stances",
        supabase
          .from("faction_stances")
          .insert(createFactionStances(orderedBills, sampleFaction.id))
          .select("id")
      );
    }

    const interviewConfig = createInterviewConfig(orderedBills);
    if (interviewConfig) {
      const [config] = await insertRows(
        "interview config",
        supabase.from("interview_configs").insert(interviewConfig).select("id")
      );
      await insertRows(
        "interview questions",
        supabase
          .from("interview_questions")
          .insert(createInterviewQuestions(config.id))
          .select("id")
      );
    }

    console.log("🎉 Database seeding completed successfully!");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    process.exit(1);
  }
}

seedDatabase();
