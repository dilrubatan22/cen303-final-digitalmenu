// Tabağını Tasarla: kalori sınırı, malzeme seçimi ve gramaj ayarı.

const limitNumber = document.querySelector("#limit-number");
const limitRange = document.querySelector("#limit-range");
const limitError = document.querySelector("#limit-error");
const allergenCount = document.querySelector("#allergen-count");
const plateList = document.querySelector("#plate-list");
const builderBar = document.querySelector(".builder-bar");
const builderMessage = document.querySelector("#builder-message");
const barTotal = document.querySelector("#bar-total");
const barLimit = document.querySelector("#bar-limit");
const barProgress = document.querySelector("#bar-progress");
const clearButton = document.querySelector("#clear-plate");

const MIN_LIMIT = Number(limitNumber.min);
const MAX_LIMIT = Number(limitNumber.max);

let builderData = null;
let avoidedAllergens = new Set();
let plateView = null;
let factsView = null;
let optionViews = [];

// main: seçilen ana malzeme, extras: eklemeler. Her biri { ingredient, grams }.
const plateState = { limit: 750, main: null, extras: [] };

function getPlateItems(state = plateState) {
  return state.main ? [state.main, ...state.extras] : [...state.extras];
}

function getKcal(items) {
  return calculateTotals(items, builderData.ingredients).kcal;
}

function findPlateItem(ingredientId) {
  return getPlateItems().find((item) => item.ingredient === ingredientId);
}

function containsAvoidedAllergen(ingredientId) {
  return builderData.ingredients[ingredientId].allergens.some((id) => avoidedAllergens.has(id));
}

// Seçim yapılırsa tabağın kaç kcal olacağını hesaplar. Ana malzeme öncekinin yerine geçer.
function getKcalAfter(option, grams, isMain) {
  const otherItems = getPlateItems().filter(
    (item) => item.ingredient !== option.ingredient && !(isMain && item === plateState.main)
  );
  return getKcal([...otherItems, { ingredient: option.ingredient, grams }]);
}

function showMessage(text, isWarning = false) {
  builderMessage.textContent = text;
  builderBar.classList.toggle("is-warning", isWarning);
}

// Gramajı değiştirir; 0 gram malzemeyi çıkarır. Sınırı aşacak artışı reddeder.
function changeGrams(option, grams, isMain) {
  const ingredient = builderData.ingredients[option.ingredient];
  const currentItem = findPlateItem(option.ingredient);
  const isIncrease = grams > (currentItem ? currentItem.grams : 0);

  if (isIncrease && getKcalAfter(option, grams, isMain) > plateState.limit) {
    const excess = getKcalAfter(option, grams, isMain) - plateState.limit;
    const action = currentItem ? "artırılamadı" : "eklenemedi";
    showMessage(`${ingredient.name} ${action}: sınır ${excess} kcal aşılırdı.`, true);
    return;
  }

  if (grams <= 0) {
    if (isMain) plateState.main = null;
    else plateState.extras = plateState.extras.filter((item) => item !== currentItem);
    showMessage(`${ingredient.name} çıkarıldı.`);
  } else if (currentItem) {
    currentItem.grams = grams;
    showMessage(`${ingredient.name}: ${grams} g`);
  } else {
    const newItem = { ingredient: option.ingredient, grams };
    if (isMain) plateState.main = newItem;
    else plateState.extras.push(newItem);
    showMessage(`${ingredient.name} eklendi.`);
  }
  savePlate();
  updateView();
}

function createStepper(label, symbol) {
  return createElement("button", {
    className: "stepper",
    text: symbol,
    attributes: { type: "button", "aria-label": label },
  });
}

// Satır bir kez oluşturulur, sonra yerinde güncellenir; böylece klavye odağı kaybolmaz.
function createOptionView(option, isMain) {
  const ingredient = builderData.ingredients[option.ingredient];
  const swatch = createElement("span", { className: "swatch" });
  swatch.style.backgroundColor = ingredient.color;

  const info = createElement("span", { className: "option__info" });
  const decreaseButton = createStepper(`${ingredient.name}: ${option.step} g azalt`, "−");
  const increaseButton = createStepper(`${ingredient.name}: ${option.step} g artır`, "+");
  const gramsOutput = createElement("output");
  const toggleButton = createElement("button", {
    className: "button button--outline button--small",
    attributes: { type: "button" },
  });

  const row = createElement("li", { className: "option" }, [
    createElement("div", {}, [
      createElement("span", { className: "option__name" }, [swatch, ingredient.name]),
      info,
    ]),
    createElement("div", { className: "option__actions" }, [
      decreaseButton,
      gramsOutput,
      increaseButton,
      toggleButton,
    ]),
  ]);

  decreaseButton.addEventListener("click", () => {
    const { grams } = findPlateItem(option.ingredient);
    if (grams > option.step) changeGrams(option, grams - option.step, isMain);
    else showMessage(`${ingredient.name} en az ${option.step} g olabilir. Tamamen çıkarmak için Çıkar'a bas.`, true);
  });
  increaseButton.addEventListener("click", () => {
    changeGrams(option, findPlateItem(option.ingredient).grams + option.step, isMain);
  });
  toggleButton.addEventListener("click", () => {
    changeGrams(option, findPlateItem(option.ingredient) ? 0 : option.grams, isMain);
  });

  function update() {
    const item = findPlateItem(option.ingredient);
    const isSelected = Boolean(item);
    const grams = isSelected ? item.grams : option.grams;
    const nextGrams = isSelected ? grams + option.step : option.grams;
    const wouldExceed = getKcalAfter(option, nextGrams, isMain) > plateState.limit;
    const allergenNames = getAllergenNames(new Set(ingredient.allergens), builderData);

    row.hidden = containsAvoidedAllergen(option.ingredient);
    row.classList.toggle("is-selected", isSelected);
    info.textContent = [`${grams} g, ${calculateKcal(ingredient, grams)} kcal`, ...allergenNames].join(" · ");
    gramsOutput.textContent = `${grams} g`;
    [decreaseButton, gramsOutput, increaseButton].forEach((control) => {
      control.hidden = !isSelected;
    });
    increaseButton.setAttribute("aria-disabled", String(wouldExceed));
    decreaseButton.setAttribute("aria-disabled", String(grams <= option.step));

    const addLabel = wouldExceed ? "Sığmıyor" : isMain ? "Seç" : "Ekle";
    toggleButton.textContent = isSelected ? "Çıkar" : addLabel;
    toggleButton.setAttribute("aria-label", `${ingredient.name}: ${toggleButton.textContent}`);
    toggleButton.setAttribute("aria-disabled", String(!isSelected && wouldExceed));
  }

  return { row, update };
}

function renderOptionGroups(container, groups, isMain) {
  const groupElements = groups.map((group) => {
    const views = group.options.map((option) => createOptionView(option, isMain));
    const emptyNote = createElement("p", {
      className: "option__empty",
      text: "Bu gruptaki tüm malzemeler alerjen seçimin nedeniyle gizli.",
    });
    optionViews.push(...views, {
      update: () => {
        emptyNote.hidden = views.some((view) => !view.row.hidden);
      },
    });
    return createElement("div", {}, [
      createElement("h3", { text: group.name }),
      createElement("ul", {}, views.map((view) => view.row)),
      emptyNote,
    ]);
  });
  container.replaceChildren(...groupElements);
}

function renderPlateList(items) {
  if (items.length === 0) {
    plateList.replaceChildren(
      createElement("li", { text: "Tabağın boş. Bir ana malzeme seçerek başla." })
    );
    return;
  }
  const rows = items.map((item) => {
    const ingredient = builderData.ingredients[item.ingredient];
    const swatch = createElement("span", { className: "swatch" });
    swatch.style.backgroundColor = ingredient.color;
    return createElement("li", {}, [
      swatch,
      createElement("span", { text: `${ingredient.name}, ${item.grams} g` }),
      createElement("span", { text: `${calculateKcal(ingredient, item.grams)} kcal` }),
    ]);
  });
  const allergenNote = createElement("p", { className: "contains" });
  updateAllergenNote(allergenNote, items, builderData);
  plateList.replaceChildren(...rows, createElement("li", {}, [allergenNote]));
}

function updateView() {
  const items = getPlateItems();
  const totals = calculateTotals(items, builderData.ingredients);

  optionViews.forEach((view) => view.update());
  plateView.update(items);
  factsView.update(totals);
  renderPlateList(items);

  barTotal.textContent = String(totals.kcal);
  barLimit.textContent = String(plateState.limit);
  barProgress.max = plateState.limit;
  barProgress.value = Math.min(totals.kcal, plateState.limit);
  clearButton.hidden = items.length === 0;
  allergenCount.textContent = avoidedAllergens.size > 0 ? `(${avoidedAllergens.size} seçili)` : "";
}

function savePlate() {
  writeStorage(STORAGE_KEYS.plate, plateState);
}

// Kayıtlı tabağı okur; bilinmeyen malzeme veya bozuk gramaj varsa atlar.
function restorePlate() {
  const saved = readStorage(STORAGE_KEYS.plate, {}) || {};
  const collectIds = (groups) => groups.flatMap((group) => group.options.map((option) => option.ingredient));
  const mainIds = collectIds(builderData.builder.main);
  const extraIds = collectIds(builderData.builder.extras);
  const isValidItem = (item, ids) =>
    Boolean(item) && ids.includes(item.ingredient) && Number.isFinite(item.grams) && item.grams > 0;

  const isValidLimit = Number.isInteger(saved.limit) && saved.limit >= MIN_LIMIT && saved.limit <= MAX_LIMIT;
  plateState.limit = isValidLimit ? saved.limit : builderData.builder.defaultLimit;
  plateState.main = isValidItem(saved.main, mainIds) ? saved.main : null;
  plateState.extras = Array.isArray(saved.extras)
    ? saved.extras.filter((item) => isValidItem(item, extraIds))
    : [];
  limitNumber.value = plateState.limit;
  limitRange.value = plateState.limit;
}

function changeLimit(value, sourceInput) {
  const limit = Number(value);
  const isValid = value !== "" && Number.isInteger(limit) && limit >= MIN_LIMIT && limit <= MAX_LIMIT;
  limitNumber.classList.toggle("is-invalid", !isValid);
  limitNumber.setAttribute("aria-invalid", String(!isValid));
  limitError.textContent = isValid
    ? ""
    : `${MIN_LIMIT} ile ${MAX_LIMIT} arasında bir tam sayı yaz. Şu an ${plateState.limit} kcal geçerli.`;
  if (!isValid) return;

  plateState.limit = limit;
  if (sourceInput !== limitNumber) limitNumber.value = limit;
  if (sourceInput !== limitRange) limitRange.value = limit;

  const excess = getKcal(getPlateItems()) - limit;
  if (excess > 0) showMessage(`Tabağın yeni sınırdan ${excess} kcal fazla. Bir malzemeyi azalt.`, true);
  else showMessage("");
  savePlate();
  updateView();
}

// Seçilen alerjeni içeren malzemeler hem listeden gizlenir hem tabaktan çıkarılır.
function removeAvoidedItems() {
  const removedNames = getPlateItems()
    .filter((item) => containsAvoidedAllergen(item.ingredient))
    .map((item) => builderData.ingredients[item.ingredient].name);
  if (removedNames.length === 0) return;

  if (plateState.main && containsAvoidedAllergen(plateState.main.ingredient)) plateState.main = null;
  plateState.extras = plateState.extras.filter((item) => !containsAvoidedAllergen(item.ingredient));
  savePlate();
  showMessage(`Alerjen içerdiği için tabaktan çıkarıldı: ${removedNames.join(", ")}.`);
}

function setupBuilder(data) {
  builderData = data;
  avoidedAllergens = readAvoidedAllergens(data);
  restorePlate();

  plateView = createPlate(data.ingredients);
  factsView = createFacts();
  document.querySelector("#builder-plate").replaceChildren(plateView.element);
  document.querySelector("#builder-facts").replaceChildren(factsView.element);

  renderOptionGroups(document.querySelector("#main-options"), data.builder.main, true);
  renderOptionGroups(document.querySelector("#extra-options"), data.builder.extras, false);
  renderAllergenOptions(document.querySelector("#allergen-options"), data, avoidedAllergens, () => {
    removeAvoidedItems();
    updateView();
  });

  limitNumber.addEventListener("input", () => changeLimit(limitNumber.value, limitNumber));
  limitRange.addEventListener("input", () => changeLimit(limitRange.value, limitRange));
  clearButton.addEventListener("click", () => {
    plateState.main = null;
    plateState.extras = [];
    savePlate();
    showMessage("Tabak boşaltıldı.");
    updateView();
  });

  removeAvoidedItems();
  updateView();
}

loadMenuData(document.querySelector("#builder-status"), setupBuilder);
