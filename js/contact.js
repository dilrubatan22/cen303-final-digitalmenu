// İletişim formu: doğrulama, alan yanında hata mesajı, taslak ve geri bildirim.

const contactForm = document.querySelector("#contact-form");
const successBox = document.querySelector("#form-success");
const messageCounter = document.querySelector("#message-counter");
const formFields = ["name", "email", "subject", "message"].map((id) => document.getElementById(id));
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Tarayıcının kendi uyarısı yerine alan yanındaki mesajlar gösterilir.
// JavaScript kapalıysa HTML'deki required ve minlength nitelikleri devrededir.
contactForm.noValidate = true;

function getFieldError(field) {
  const value = field.value.trim();
  if (field.required && value === "") {
    return {
      name: "Adını ve soyadını yaz.",
      email: "E-posta adresini yaz.",
      subject: "Bir konu seç.",
      message: "Mesajını yaz.",
    }[field.id];
  }
  if (field.type === "email" && !EMAIL_PATTERN.test(value)) {
    return "E-posta adresi ornek@site.com biçiminde olmalı.";
  }
  if (field.minLength > 0 && value.length < field.minLength) {
    return `En az ${field.minLength} karakter yaz. Şu an ${value.length} karakter.`;
  }
  return "";
}

function validateField(field) {
  const errorText = getFieldError(field);
  document.getElementById(`${field.id}-error`).textContent = errorText;
  field.classList.toggle("is-invalid", errorText !== "");
  field.setAttribute("aria-invalid", String(errorText !== ""));
  return errorText === "";
}

function updateMessageCounter() {
  const messageField = document.getElementById("message");
  messageCounter.textContent = `${messageField.value.length} / ${messageField.maxLength} karakter`;
}

function saveDraft() {
  const draft = Object.fromEntries(formFields.map((field) => [field.id, field.value]));
  writeStorage(STORAGE_KEYS.contactDraft, draft);
}

function restoreDraft() {
  const draft = readStorage(STORAGE_KEYS.contactDraft, {}) || {};
  formFields.forEach((field) => {
    if (typeof draft[field.id] === "string") field.value = draft[field.id];
  });
  updateMessageCounter();
}

// Ad, kullanıcı girdisi olduğu için textContent ile yazılır.
function showSuccess(name) {
  successBox.replaceChildren(
    createElement("p", { text: `Teşekkürler ${name}, formun eksiksiz dolduruldu.` }),
    createElement("p", {
      text: "Bu site bir ders projesi olduğu için mesaj bir sunucuya iletilmez.",
    })
  );
  successBox.hidden = false;
  successBox.focus();
}

formFields.forEach((field) => {
  field.addEventListener("input", () => {
    successBox.hidden = true;
    if (field.classList.contains("is-invalid")) validateField(field);
    updateMessageCounter();
    saveDraft();
  });
  field.addEventListener("blur", () => {
    if (field.value !== "") validateField(field);
  });
});

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const invalidFields = formFields.filter((field) => !validateField(field));
  if (invalidFields.length > 0) {
    successBox.hidden = true;
    invalidFields[0].focus();
    return;
  }

  const name = document.getElementById("name").value.trim();
  contactForm.reset();
  removeStorage(STORAGE_KEYS.contactDraft);
  updateMessageCounter();
  showSuccess(name);
});

// Alt bölümdeki "Fotoğraf kaynakları" bağlantısı ilgili soruyu açık getirir.
function openLinkedQuestion() {
  if (window.location.hash === "#fotograflar") {
    document.querySelector("#fotograflar").open = true;
  }
}

window.addEventListener("hashchange", openLinkedQuestion);
openLinkedQuestion();
restoreDraft();
