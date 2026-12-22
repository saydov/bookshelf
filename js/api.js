// Поиск книг через Open Library Search API (публичный, без ключа): https://openlibrary.org/dev/docs/api/search
import { isIsbn, normalizeIsbn } from "./books.js";

const SEARCH_URL = "https://openlibrary.org/search.json";
const FIELDS = "title,author_name,first_publish_year,number_of_pages_median";
const RESULTS_LIMIT = 10;

// Если запрос похож на ISBN — ищем по ISBN, иначе по тексту (название или автор).
export async function searchBooks(query, signal) {
  const params = new URLSearchParams({ fields: FIELDS, limit: String(RESULTS_LIMIT) });
  if (isIsbn(query)) {
    params.set("isbn", normalizeIsbn(query));
  } else {
    params.set("q", query);
  }

  const response = await fetch(`${SEARCH_URL}?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`Open Library ответил ошибкой ${response.status}.`);
  }
  const data = await response.json();
  if (!Array.isArray(data.docs)) {
    throw new Error("Open Library вернул ответ в неожиданном формате.");
  }
  return data.docs.map(toBookFields);
}

// Приводим ответ API к тем же полям, что и у формы ручного добавления.
function toBookFields(doc) {
  return {
    title: doc.title ?? "Без названия",
    author: (doc.author_name ?? []).join(", "),
    year: doc.first_publish_year ?? "",
    pages: doc.number_of_pages_median ?? "",
  };
}
