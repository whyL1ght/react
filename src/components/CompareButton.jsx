import { useCompare } from "../context/CompareContext";
import { useI18n } from "../context/I18nContext";

export default function CompareButton({ planetId }) {
  const { isSelected, isFull, toggle } = useCompare();
  const { t } = useI18n();
  const selected = isSelected(planetId);

  return (
    <button
      className={`btn btn-small ${selected ? "" : "btn-outline"}`}
      onClick={() => toggle(planetId)}
      disabled={!selected && isFull}
      aria-pressed={selected}
      title={!selected && isFull ? t("compare.limit") : ""}
    >
      {selected ? t("compare.selected") : t("compare.button")}
    </button>
  );
}
