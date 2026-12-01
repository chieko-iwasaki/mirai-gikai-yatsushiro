"use client";

import { Button } from "@/components/ui/button";
import {
  ARTICLE_CATEGORIES,
  type ArticleCategoryFilter,
} from "../../../shared/utils/article-category";

export const ARTICLE_CATEGORY_OPTIONS = ARTICLE_CATEGORIES;
export type ArticleCategoryOption = ArticleCategoryFilter;

interface BillCategoryFilterProps {
  selectedCategory: ArticleCategoryOption;
  onSelectCategory: (category: ArticleCategoryOption) => void;
}

export function BillCategoryFilter({
  selectedCategory,
  onSelectCategory,
}: BillCategoryFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      {ARTICLE_CATEGORIES.map((category) => {
        const isSelected = selectedCategory === category;
        return (
          <Button
            key={category}
            variant={isSelected ? "default" : "outline"}
            size="sm"
            onClick={() => onSelectCategory(category)}
            className={`rounded-full text-xs font-semibold transition-all ${
              isSelected
                ? "bg-brand text-white shadow-xs hover:bg-brand/90"
                : "bg-white text-mirai-text hover:bg-brand-light border-mirai-border"
            }`}
          >
            {category}
          </Button>
        );
      })}
    </div>
  );
}
