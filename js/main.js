// Точка входа: состояние приложения и обработчики событий.
import { searchBooks } from "./api.js";
import { createBook, isSameBook, validateBookFields } from "./books.js";
import { loadBooks, saveBooks } from "./storage.js";
import * as ui from "./ui.js";

const SEARCH_TIMEOUT_MS = 15000;

const elements = {
  searchForm: document.querySelector("#search-form"),
  searchStatus: document.querySelector("#search-status"),
  results: document.querySelector("#search-results"),
  manual: document.querySelector("#manual"),
  addForm: document.querySelector("#add-form"),
  shelfTitle: document.querySelector("#shelf-title"),
  shelfStats: document.querySelector("#shelf-stats"),
  filters: document.querySelector("#shelf-filters"),
  shelfStatus: document.querySelector("#shelf-status"),
  shelf: document.querySelector("#shelf-list"),
  shelfEmpty: document.querySelector("#shelf-empty"),
};

let books = loadBooks();
let results = [];
let filter = "all";
let searchController = null;

function render() {
  ui.renderShelf(elements.shelf, elements.shelfEmpty, books, filter);
  ui.renderStats(elements.shelfStats, books);
  ui.renderResults(elements.results, results, isOnShelf);
}

function isOnShelf(fields) {
  return books.some((book) => isSameBook(book, fields));
}

function updateBooks(nextBooks) {
  books = nextBooks;
  if (!saveBooks(books)) {
    ui.showMessage(elements.shelfStatus, "Не удалось сохранить изменения: хранилище браузера недоступно.", "error");
  }
  render();
}

function setFilter(nextFilter) {
  filter = nextFilter;
  ui.markActiveFilter(elements.filters, filter);
}

// Возвращает true, если книга добавлена, и false, если она уже есть на полке.
function addToShelf(fields) {
  if (isOnShelf(fields)) {
    ui.showMessage(elements.shelfStatus, `«${fields.title}» уже на полке.`);
    return false;
  }
  const book = createBook(fields);
  // Сначала сообщение об успехе: если сохранить не получится, updateBooks заменит его ошибкой.
  ui.showMessage(elements.shelfStatus, `Добавлено: «${book.title}».`);
  setFilter("all");
  updateBooks([book, ...books]);
  return true;
}

function describeSearchError(error) {
  if (error.name === "TimeoutError") {
    return `Open Library не ответил за ${SEARCH_TIMEOUT_MS / 1000} секунд.`;
  }
  if (!navigator.onLine || error instanceof TypeError) {
    return "Нет связи с Open Library. Проверьте подключение к интернету.";
  }
  return error.message;
}

elements.searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = elements.searchForm.elements.query.value.trim();
  if (!query) {
    ui.showMessage(elements.searchStatus, "Введите название, автора или ISBN.", "error");
    return;
  }

  // Новый поиск отменяет предыдущий, чтобы старый ответ не перезаписал свежий.
  searchController?.abort();
  const controller = new AbortController();
  searchController = controller;
  ui.showMessage(elements.searchStatus, "Ищу…");

  try {
    results = await searchBooks(query, AbortSignal.any([controller.signal, AbortSignal.timeout(SEARCH_TIMEOUT_MS)]));
    ui.showMessage(
      elements.searchStatus,
      results.length > 0 ? `Найдено: ${results.length}.` : "Ничего не нашлось. Попробуйте другой запрос или добавьте книгу вручную.",
    );
  } catch (error) {
    if (controller.signal.aborted) {
      return;
    }
    results = [];
    ui.showMessage(elements.searchStatus, `${describeSearchError(error)} Книгу можно добавить вручную.`, "error");
    elements.manual.open = true;
  }
  render();
});

// Делегирование: один обработчик на весь список результатов вместо обработчика на каждой кнопке.
elements.results.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action='add']");
  if (!button) {
    return;
  }
  const index = button.dataset.index;
  addToShelf(results[Number(index)]);
  // После перерисовки кнопка новая — возвращаем фокус на кнопку того же результата.
  elements.results.querySelector(`[data-index="${index}"]`)?.focus();
});

elements.addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = {};
  for (const [name, value] of new FormData(elements.addForm)) {
    fields[name] = value.trim();
  }

  const firstInvalid = ui.showFieldErrors(elements.addForm, validateBookFields(fields));
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  if (addToShelf(fields)) {
    elements.addForm.reset();
  }
  elements.addForm.elements.title.focus();
});

elements.filters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (button) {
    setFilter(button.dataset.filter);
    render();
  }
});

elements.shelf.addEventListener("change", (event) => {
  const select = event.target.closest("select[data-action='status']");
  if (!select) {
    return;
  }
  const id = select.closest(".book").dataset.id;
  updateBooks(books.map((book) => (book.id === id ? { ...book, status: select.value } : book)));
  // Если книга осталась видна при текущем фильтре — фокус обратно на её список статусов, иначе на заголовок полки.
  const sameSelect = elements.shelf.querySelector(`[data-id="${CSS.escape(id)}"] select`);
  (sameSelect ?? elements.shelfTitle).focus();
});

elements.shelf.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action='remove']");
  if (!button) {
    return;
  }
  const id = button.closest(".book").dataset.id;
  const removed = books.find((book) => book.id === id);
  ui.showMessage(elements.shelfStatus, `Удалено: «${removed.title}».`);
  updateBooks(books.filter((book) => book.id !== id));
  elements.shelfTitle.focus();
});

ui.renderFilters(elements.filters, filter);
render();
