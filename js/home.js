// Ana sayfa: denenebilir lazanya örneği ve kategori kartları.

const DEMO_DISH_ID = "klasik-lazanya";

function createCategoryCard(category, dishCount) {
  const link = createElement(
    "a",
    { className: "category-card", attributes: { href: `menu.html?kategori=${category.id}` } },
    [
      createElement("img", {
        attributes: { src: category.image, alt: category.alt, width: 120, height: 120 },
      }),
      createElement("strong", { text: category.name }),
      createElement("small", { text: `${dishCount} yemek` }),
    ]
  );
  return createElement("li", {}, [link]);
}

function renderHome(data) {
  const demoDish = data.dishes.find((dish) => dish.id === DEMO_DISH_ID);
  document.querySelector("#demo").replaceChildren(createDishDetail(demoDish, data));

  const cards = data.categories.ana.map((category) => {
    const dishCount = data.dishes.filter(
      (dish) => dish.menu === "ana" && dish.category === category.id
    ).length;
    return createCategoryCard(category, dishCount);
  });
  document.querySelector("#category-grid").replaceChildren(...cards);
}

loadMenuData(document.querySelector("#demo-status"), renderHome);
