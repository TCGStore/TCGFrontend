import type { ProductCardFieldsFragment } from "@/graphql/generated";
import { conditionLabel, conditionShort, languageLabel, languageShort, productTypeLabel } from "@/lib/catalog";

export function ProductChips({ product }: { product: ProductCardFieldsFragment }) {
  const { card, sealed } = product;

  if (card) {
    return (
      <div className="chips">
        {card.grading ? (
          <span className="chip chip-graded" title={`Gradeada por ${card.grading.company}`}>
            {card.grading.company} {card.grading.grade}
          </span>
        ) : (
          <span className="chip" title={conditionLabel(card.condition)}>
            {conditionShort(card.condition)}
          </span>
        )}
        <span className="chip" title={languageLabel(card.language)}>
          {languageShort(card.language)}
        </span>
      </div>
    );
  }

  return (
    <div className="chips">
      <span className="chip chip-type">{productTypeLabel(product.type)}</span>
      {sealed ? (
        <span className="chip" title={languageLabel(sealed.language)}>
          {languageShort(sealed.language)}
        </span>
      ) : null}
    </div>
  );
}
