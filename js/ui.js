// Отрисовка: строит DOM из данных. Пользовательский текст попадает в страницу только через textContent.
import { STATUSES, countByStatus } from "./books.js";

const FILTERS = { all: "Все", ...STATUSES };

const bookTemplate = document.querySelector("#book-template");
const resultTemplate = document.querySelector("#result-template");

export function renderFilters(container, activeFilter) {
  for (const [value, label] of Object.entries(FILTERS)) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.filter = value;
    button.textContent = label;
    container.appendChild(button);
  }
  markActiveFilter(container, activeFilter);
}

export function markActiveFilter(container, activeFilter) {
  for (const button of container.querySelectorAll("button[data-filter]")) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === activeFilter));
  }
}

export function renderShelf(list, emptyMessage, books, filter) {
  const visible = filter === "all" ? books : books.filter((book) => book.status === filter);
  list.replaceChildren(...visible.map(createBookItem));

  emptyMessage.hidden = visible.length > 0;
  emptyMessage.textContent =
    books.length === 0
      ? "Полка пока пустая. Найдите книгу через поиск или добавьте вручную."
      : "Книг с таким статусом нет.";
}

export function renderStats(element, books) {
  const counts = countByStatus(books);
  const parts = Object.entries(STATUSES).map(([status, label]) => `${label.toLowerCase()}: ${counts[status]}`);
  element.textContent = `Всего книг: ${books.length} (${parts.join(", ")})`;
}

export function renderResults(list, results, isOnShelf) {
  list.replaceChildren(
    ...results.map((result, index) => {
      const item = cloneTemplate(resultTemplate);
      fillBookInfo(item, result);
      const button = item.querySelector("[data-action='add']");
      button.dataset.index = index;
      if (isOnShelf(result)) {
        button.textContent = "На полке";
        button.setAttribute("aria-disabled", "true");
      }
      button.setAttribute("aria-label", `${button.textContent}: «${result.title}»`);
      return item;
    }),
  );
}

export function showMessage(element, text, type = "info") {
  element.textContent = text;
  element.classList.toggle("status--error", type === "error");
}

// Показывает ошибки под полями формы. Возвращает первое поле с ошибкой (или null), чтобы перевести на него фокус.
export function showFieldErrors(form, errors) {
  let firstInvalid = null;
  for (const input of form.querySelectorAll("input[name]")) {
    const message = errors[input.name] ?? "";
    const errorElement = document.getElementById(input.getAttribute("aria-describedby"));
    errorElement.textContent = message;
    errorElement.hidden = !message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
    if (message && !firstInvalid) {
      firstInvalid = input;
    }
  }
  return firstInvalid;
}

function createBookItem(book) {
  const item = cloneTemplate(bookTemplate);
  item.dataset.id = book.id;
  item.dataset.status = book.status;
  fillBookInfo(item, book);

  const select = item.querySelector("[data-action='status']");
  select.setAttribute("aria-label", `Статус книги «${book.title}»`);
  for (const [value, label] of Object.entries(STATUSES)) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    option.selected = value === book.status;
    select.appendChild(option);
  }

  item.querySelector("[data-action='remove']").setAttribute("aria-label", `Удалить «${book.title}»`);
  return item;
}

function cloneTemplate(template) {
  return template.content.firstElementChild.cloneNode(true);
}

function fillBookInfo(item, { title, author, year, pages }) {
  item.querySelector(".book-title").textContent = title;
  item.querySelector(".book-meta").textContent = [author || "Автор не указан", year, pages && `${pages} стр.`]
    .filter(Boolean)
    .join(" · ");
}
