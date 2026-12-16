// Ana sayfa: malzemeleri çıkarılabilen lazanya tabağı ve kategori kartları.

const DEMO_DISH_ID = "klasik-lazanya";

// Tabağın yanındaki düğmeler malzemeyi çıkarır veya geri ekler.
function renderDemo(dish, data) {
  const removedIds = new Set();
  const plate = createPlate(data.ingredients);
  const allergenNote = document.querySelector("#demo-allergens");

  function update() {
    const currentItems = dish.items.filter((item) => !removedIds.has(item.ingredient));
    plate.update(currentItems);
    updateAllergenNote(allergenNote, currentItems, data);
  }

  const chips = dish.items
    .filter((item) => item.removable)
    .map((item) => {
      const ingredient = data.ingredients[item.ingredient];
      const swatch = createElement("span", { className: "swatch" });
      swatch.style.backgroundColor = ingredient.color;
      const chip = createElement(
        "button",
        { className: "ingredient-chip", attributes: { type: "button", "aria-pressed": "true" } },
        [
          swatch,
          createElement("span", { className: "ingredient-chip__name", text: ingredient.name }),
          createElement("span", { text: `${calculateKcal(ingredient, item.grams)} kcal` }),
        ]
      );
      chip.addEventListener("click", () => {
        if (removedIds.has(item.ingredient)) removedIds.delete(item.ingredient);
        else removedIds.add(item.ingredient);
        const isRemoved = removedIds.has(item.ingredient);
        chip.classList.toggle("is-removed", isRemoved);
        chip.setAttribute("aria-pressed", String(!isRemoved));
        update();
      });
      chip.addEventListener("mouseenter", () => plate.highlight(item.ingredient, true));
      chip.addEventListener("mouseleave", () => plate.highlight(item.ingredient, false));
      return chip;
    });

  update();
  document.querySelector("#demo-plate").replaceChildren(plate.element);
  document.querySelector("#demo-chips").replaceChildren(...chips);
}

function createCategoryCard(category, dishCount) {
  const link = createElement(
    "a",
    { className: "category-card", attributes: { href: `menu.html?kategori=${category.id}` } },
    [
      createElement("img", {
        attributes: { src: category.image, alt: category.alt, width: 640, height: 640 },
      }),
      createElement("span", { className: "category-card__text" }, [
        createElement("strong", { text: category.name }),
        createElement("small", { text: `${dishCount} yemek` }),
      ]),
    ]
  );
  return createElement("li", {}, [link]);
}

function renderHome(data) {
  renderDemo(data.dishes.find((dish) => dish.id === DEMO_DISH_ID), data);

  const cards = data.categories.ana.map((category) => {
    const dishCount = data.dishes.filter(
      (dish) => dish.menu === "ana" && dish.category === category.id
    ).length;
    return createCategoryCard(category, dishCount);
  });
  document.querySelector("#category-grid").replaceChildren(...cards);
}

loadMenuData(document.querySelector("#demo-status"), renderHome);
