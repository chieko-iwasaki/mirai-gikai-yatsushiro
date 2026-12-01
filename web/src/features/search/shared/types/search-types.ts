export type SearchTab = "all" | "bills" | "topics";

export type BillSearchResult = {
  id: string;
  title: string;
  summary: string | null;
  session: string;
  publishedAt: string | null;
  tags: string[];
};

export type TopicSearchResult = {
  id: string;
  title: string;
  category: string;
  summary: string;
};

export type SearchResults = {
  bills: BillSearchResult[];
  topics: TopicSearchResult[];
};
