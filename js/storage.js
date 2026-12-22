// Хранение полки в localStorage. Версия в ключе — чтобы при смене формата не читать старые данные вслепую.
import { STATUSES } from "./books.js";

const STORAGE_KEY = "bookshelf:v1";

export function loadBooks() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(data) ? data.filter(isStoredBook) : [];
  } catch {
    // Повреждённый JSON или запрещённый доступ к хранилищу — начинаем с пустой полки.
    return [];
  }
}

// Возвращает false, если сохранить не удалось (хранилище переполнено или отключено).
export function saveBooks(books) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    return true;
  } catch {
    return false;
  }
}

function isStoredBook(item) {
  return (
    typeof item?.id === "string" &&
    typeof item.title === "string" &&
    typeof item.author === "string" &&
    Object.hasOwn(STATUSES, item.status)
  );
}
