// Данные: статусы книг, создание записи, проверка полей формы.

export const STATUSES = {
  want: "Хочу прочитать",
  reading: "Читаю",
  done: "Прочитано",
};

// ISBN-10: девять цифр и контрольный символ (цифра или X). ISBN-13: начинается с 978 или 979.
const ISBN_PATTERN = /^(?:\d{9}[\dX]|97[89]\d{10})$/;
// В названии должна быть хотя бы одна буква или цифра на любом языке.
const HAS_TEXT_PATTERN = /[\p{L}\p{N}]/u;
// Имя автора: буквы, пробелы, точки, запятые (несколько авторов), дефисы и апострофы.
const AUTHOR_PATTERN = /^[\p{L}\s.,'’-]+$/u;
const YEAR_PATTERN = /^\d{1,4}$/;
const PAGES_PATTERN = /^[1-9]\d{0,4}$/;

export function normalizeIsbn(value) {
  return value.replace(/[\s-]/g, "").toUpperCase();
}

export function isIsbn(value) {
  return ISBN_PATTERN.test(normalizeIsbn(value));
}

// Возвращает объект { имяПоля: текстОшибки }. Пустой объект — ошибок нет.
export function validateBookFields({ title, author, year, pages }) {
  const errors = {};
  const currentYear = new Date().getFullYear();

  if (!HAS_TEXT_PATTERN.test(title)) {
    errors.title = "Укажите название книги.";
  }
  if (author && !AUTHOR_PATTERN.test(author)) {
    errors.author = "Только буквы, пробелы, точки, запятые, дефисы и апострофы.";
  }
  if (year && !(YEAR_PATTERN.test(year) && Number(year) <= currentYear)) {
    errors.year = `Год — целое число не больше ${currentYear}.`;
  }
  if (pages && !PAGES_PATTERN.test(pages)) {
    errors.pages = "Целое число от 1 до 99999.";
  }
  return errors;
}

export function createBook({ title, author, year, pages }) {
  return {
    id: crypto.randomUUID(),
    title,
    author,
    year: year ? Number(year) : null,
    pages: pages ? Number(pages) : null,
    status: "want",
  };
}

// Одна и та же книга: совпадают название и автор без учёта регистра и лишних пробелов.
export function isSameBook(a, b) {
  return bookKey(a) === bookKey(b);
}

function bookKey({ title, author }) {
  return [title, author].map((part) => part.trim().toLowerCase().replace(/\s+/g, " ")).join("|");
}

export function countByStatus(books) {
  const counts = { want: 0, reading: 0, done: 0 };
  for (const book of books) {
    counts[book.status] += 1;
  }
  return counts;
}
