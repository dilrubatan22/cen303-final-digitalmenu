// Kalori tabağı, besin etiketi ve yemek ayrıntısı bileşenleri.

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const SLICE_RADIUS = 43;
const SLICE_GAP = 4; // Binde cinsinden dilim aralığı (pathLength = 1000)

function createSvgElement(tagName, attributes = {}) {
  const element = document.createElementNS(SVG_NAMESPACE, tagName);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  return element;
}

// Her malzemenin kalori payını bir dilim olarak çizen tabak.
// update() dilimleri silmeden değiştirdiği için CSS geçişi çalışır.
function createPlate(ingredients) {
  const svg = createSvgElement("svg", { viewBox: "0 0 120 120", class: "plate", role: "img" });
  const sliceGroup = createSvgElement("g", { transform: "rotate(-90 60 60)" });
  const totalText = createSvgElement("text", { x: 60, y: 66, class: "plate__total" });
  const unitText = createSvgElement("text", { x: 60, y: 78, class: "plate__unit" });
  const slices = new Map();
  unitText.textContent = "kcal";

  svg.append(
    createSvgElement("circle", { cx: 60, cy: 60, r: 59, class: "plate__base" }),
    createSvgElement("circle", { cx: 60, cy: 60, r: 55, class: "plate__rim" }),
    sliceGroup,
    totalText,
    unitText
  );

  function getSlice(ingredientId) {
    if (!slices.has(ingredientId)) {
      const slice = createSvgElement("circle", {
        cx: 60,
        cy: 60,
        r: SLICE_RADIUS,
        pathLength: 1000,
        class: "plate__slice",
        stroke: ingredients[ingredientId].color,
      });
      slice.append(createSvgElement("title"));
      sliceGroup.append(slice);
      slices.set(ingredientId, slice);
    }
    return slices.get(ingredientId);
  }

  function update(items) {
    const total = calculateTotals(items, ingredients).kcal;
    const activeIds = new Set(items.map((item) => item.ingredient));
    let start = 0;

    items.forEach((item) => {
      const ingredient = ingredients[item.ingredient];
      const kcal = calculateKcal(ingredient, item.grams);
      const size = total === 0 ? 0 : (kcal / total) * 1000;
      const visibleSize = size > SLICE_GAP * 2 && items.length > 1 ? size - SLICE_GAP : size;
      const slice = getSlice(item.ingredient);
      slice.style.strokeDasharray = `${visibleSize} ${1000 - visibleSize}`;
      slice.style.strokeDashoffset = String(-start);
      slice.style.visibility = "visible";
      slice.querySelector("title").textContent = `${ingredient.name}: ${kcal} kcal`;
      start += size;
    });

    slices.forEach((slice, ingredientId) => {
      if (!activeIds.has(ingredientId)) slice.style.visibility = "hidden";
    });

    totalText.textContent = String(total);
    svg.setAttribute("aria-label", `Tabağın toplamı ${total} kcal`);
  }

  function highlight(ingredientId, isActive) {
    const slice = slices.get(ingredientId);
    if (slice) slice.classList.toggle("is-active", isActive);
  }

  return { element: svg, update, highlight };
}

// Besin etiketi: gram ve enerjideki pay.
function createFacts() {
  const list = createElement("dl", { className: "facts" });

  function update(totals) {
    const shares = calculateEnergyShares(totals);
    const rows = [
      ["Protein", totals.protein, shares.protein],
      ["Karbonhidrat", totals.carb, shares.carb],
      ["Yağ", totals.fat, shares.fat],
    ].map(([label, grams, share]) =>
      createElement("div", {}, [
        createElement("dt", { text: label }),
        createElement("dd", { text: `${Math.round(grams)} g` }),
        createElement("dd", {
          className: "facts__share",
          text: `%${share}`,
          attributes: { title: "Enerjideki payı" },
        }),
      ])
    );
    const kcalRow = createElement("div", { className: "facts__kcal" }, [
      createElement("dt", { text: "Kalori" }),
      createElement("dd", { text: `${totals.kcal} kcal` }),
    ]);
    list.replaceChildren(kcalRow, ...rows);
  }

  return { element: list, update };
}

function updateAllergenNote(element, items, data) {
  const names = getAllergenNames(findAllergens(items, data.ingredients), data);
  if (names.length === 0) {
    element.textContent = "Listedeki alerjenlerden hiçbiri yok.";
    return;
  }
  element.replaceChildren(createElement("strong", { text: "İçerir: " }), names.join(", "));
}

// Malzemeleri çıkarılıp geri eklenebilen yemek görünümü.
function createDishDetail(dish, data) {
  const { ingredients } = data;
  const removedIds = new Set();
  const originalKcal = calculateTotals(dish.items, ingredients).kcal;

  const plate = createPlate(ingredients);
  const facts = createFacts();
  const note = createElement("p", {
    className: "dish-detail__note",
    attributes: { "aria-live": "polite" },
  });
  const allergenNote = createElement("p", {
    className: "contains",
    attributes: { "aria-live": "polite" },
  });

  function update() {
    const currentItems = dish.items.filter((item) => !removedIds.has(item.ingredient));
    const totals = calculateTotals(currentItems, ingredients);
    plate.update(currentItems);
    facts.update(totals);
    updateAllergenNote(allergenNote, currentItems, data);
    note.textContent =
      removedIds.size === 0
        ? ""
        : `${originalKcal} yerine ${totals.kcal} kcal (${originalKcal - totals.kcal} kcal azaldı)`;
  }

  function createIngredientRow(item) {
    const ingredient = ingredients[item.ingredient];
    const swatch = createElement("span", { className: "swatch" });
    swatch.style.backgroundColor = ingredient.color;

    const nameCell = createElement("th", { attributes: { scope: "row" } }, [swatch, ingredient.name]);
    if (ingredient.allergens.length > 0) {
      const allergenNames = getAllergenNames(new Set(ingredient.allergens), data);
      nameCell.append(
        createElement("span", { className: "ingredients__allergens", text: allergenNames.join(", ") })
      );
    }

    const actionCell = createElement("td", { className: "ingredients__action" });
    const row = createElement("tr", {}, [
      nameCell,
      createElement("td", { className: "ingredients__number", text: item.grams }),
      createElement("td", {
        className: "ingredients__number",
        text: calculateKcal(ingredient, item.grams),
      }),
      actionCell,
    ]);

    if (item.removable) {
      const button = createElement("button", {
        className: "button button--outline",
        attributes: { type: "button" },
      });
      const updateButton = () => {
        const isRemoved = removedIds.has(item.ingredient);
        button.textContent = isRemoved ? "Geri ekle" : "Çıkar";
        button.setAttribute("aria-label", `${ingredient.name}: ${button.textContent}`);
        row.classList.toggle("is-removed", isRemoved);
      };
      button.addEventListener("click", () => {
        if (removedIds.has(item.ingredient)) removedIds.delete(item.ingredient);
        else removedIds.add(item.ingredient);
        updateButton();
        update();
      });
      updateButton();
      actionCell.append(button);
    } else {
      actionCell.append(createElement("span", { className: "ingredients__fixed", text: "Sabit" }));
    }

    row.addEventListener("mouseenter", () => plate.highlight(item.ingredient, true));
    row.addEventListener("mouseleave", () => plate.highlight(item.ingredient, false));
    return row;
  }

  const headings = ["Malzeme", "Gram", "kcal", "Çıkar"].map((text) =>
    createElement("th", { text, attributes: { scope: "col" } })
  );
  const table = createElement("table", { className: "ingredients" }, [
    createElement("caption", { className: "visually-hidden", text: `${dish.name} malzemeleri` }),
    createElement("thead", {}, [createElement("tr", {}, headings)]),
    createElement("tbody", {}, dish.items.map(createIngredientRow)),
  ]);

  update();
  return createElement("div", { className: "dish-detail" }, [
    createElement("div", { className: "dish-detail__summary" }, [
      plate.element,
      createElement("div", {}, [facts.element, allergenNote]),
    ]),
    createElement("div", {}, [table, note]),
  ]);
}

// Fotoğraf ve altındaki kaynak satırı. El yapımı ürünlerin fotoğrafı site sahibinindir.
function createDishPhoto(dish) {
  const { photo } = dish;
  const caption = createElement("figcaption");
  if (dish.handmade) {
    caption.textContent = "El yapımı ürün. Fotoğraf: site sahibine ait.";
  } else {
    const license = photo.licenseUrl
      ? createElement("a", { text: photo.license, attributes: { href: photo.licenseUrl } })
      : photo.license;
    caption.append(
      "Temsili fotoğraf: ",
      createElement("a", { text: photo.title, attributes: { href: photo.source } }),
      `, ${photo.author}, `,
      license,
      ". Kırpıldı."
    );
  }
  return createElement("figure", { className: "dish-photo" }, [
    createElement("img", { attributes: { src: photo.src, alt: photo.alt, width: 800, height: 600 } }),
    caption,
  ]);
}

function openDishDialog(dish, data) {
  const closeButton = createElement("button", {
    className: "button button--outline button--small",
    text: "Kapat",
    attributes: { type: "button" },
  });
  const dialog = createElement(
    "dialog",
    { className: "dish-dialog", attributes: { "aria-labelledby": "dialog-title" } },
    [
      createElement("div", { className: "dish-dialog__head" }, [
        createElement("h2", { text: dish.name, attributes: { id: "dialog-title" } }),
        closeButton,
      ]),
      createDishPhoto(dish),
      createDishDetail(dish, data),
    ]
  );

  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const box = dialog.getBoundingClientRect();
    const isOutside =
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom;
    // Klavyeyle basılan düğmeler 0,0 konumu bildirir; yalnızca dialog'un kendisine bakılır.
    if (event.target === dialog && isOutside) dialog.close();
  });
  dialog.addEventListener("close", () => dialog.remove());

  document.body.append(dialog);
  dialog.showModal();
}
