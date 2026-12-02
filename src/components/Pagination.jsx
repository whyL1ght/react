import { useI18n } from "../context/I18nContext";

export default function Pagination({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) {
  const { t } = useI18n();

  return (
    <div className="pagination">
      <button
        className="btn btn-small"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        {t("pagination.prev")}
      </button>
      <span>{t("pagination.page", { page, total: totalPages })}</span>
      <button
        className="btn btn-small"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        {t("pagination.next")}
      </button>
      <label>
        {t("pagination.perPage")}{" "}
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(e.target.value)}
        >
          <option value="6">6</option>
          <option value="12">12</option>
          <option value="24">24</option>
        </select>
      </label>
    </div>
  );
}
