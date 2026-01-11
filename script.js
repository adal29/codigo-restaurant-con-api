// =======================================================
// 1. CONFIGURACIÓN Y VARIABLES GLOBALES
// =======================================================

const apiKey = '1'; 
const defaultCategory = 'Seafood'; 
const BASE_URL = `https://www.themealdb.com/api/json/v1/${apiKey}/`;
// 🛑 NUEVO ENDPOINT para detalles
const CATEGORIES_URL = `${BASE_URL}list.php?c=list`;
const FILTER_URL = `${BASE_URL}filter.php?c=`;
const LOOKUP_URL = `${BASE_URL}lookup.php?i=`; 
// Elementos del DOM principal
const categoryBar = document.getElementById('category-bar'); 
const menuContainer = document.getElementById('menu-container'); 
const dishGrid = document.getElementById('dish-grid');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotalElement = document.getElementById('cart-total');
const checkoutButton = document.getElementById('checkout-button');

// 🛑 Elementos del DOM de la Modal
const dishModal = document.getElementById('dish-modal');
const closeButton = document.querySelector('.close-button');
const modalDishImage = document.getElementById('modal-dish-image');
const modalDishName = document.getElementById('modal-dish-name');
const modalDishDescription = document.getElementById('modal-dish-description');
const modalIngredientsList = document.getElementById('modal-dish-ingredients-list');
const modalDishPrice = document.getElementById('modal-dish-price'); 
const modalAddToCartButton = document.getElementById('modal-add-to-cart');


// Estado de la aplicación
let shoppingCart = [];
let loadedDishes = {}; // Almacén de platos (solo ID, Título, Precio)
let currentDishIdInModal = null; // ID del plato actualmente en la modal

// =======================================================
// 2. LÓGICA DE CATEGORÍAS (Se mantiene igual)
// =======================================================

async function fetchCategories() {
    try {
        const response = await fetch(CATEGORIES_URL);
        const data = await response.json();
        
        if (data.meals) {
            renderCategories(data.meals);
        }
    } catch (error) {
        console.error('Error al obtener categorías:', error);
        categoryBar.innerHTML = '<p>Error al cargar categorías.</p>';
    }
}

function renderCategories(categories) {
    categoryBar.innerHTML = ''; 
    
    const limitedCategories = categories.slice(0, 8); 

    limitedCategories.forEach(category => {
        const categoryName = category.strCategory;
        const button = document.createElement('button');
        button.className = 'category-button';
        button.textContent = categoryName;
        button.dataset.category = categoryName;

        button.addEventListener('click', () => {
            document.querySelectorAll('.category-button').forEach(btn => {
                btn.classList.remove('active');
            });
            button.classList.add('active');
            fetchMealsByCategory(categoryName);
        });
        categoryBar.appendChild(button);
    });

    const defaultButton = document.querySelector(`.category-button[data-category="${defaultCategory}"]`);
    if (defaultButton) {
        defaultButton.classList.add('active');
        fetchMealsByCategory(defaultCategory); 
    }
}

// =======================================================
// 3. OBTENER Y RENDERIZAR PLATOS FILTRADOS
// =======================================================

async function fetchMealsByCategory(category) {
    menuContainer.querySelector('h2').textContent = `Platos en Categoría: ${category}`;
    dishGrid.innerHTML = '<p>Cargando platos...</p>'; 
    loadedDishes = {}; 
    
    try {
        const url = `${FILTER_URL}${category}`;
        const response = await fetch(url);
        const data = await response.json(); 
        
        if (data.meals && data.meals.length > 0) {
            renderMenu(data.meals); 
        } else {
            dishGrid.innerHTML = `<p>No se encontraron platos en la categoría "${category}".</p>`;
        }
    } catch (error) {
        console.error('Error al filtrar platos:', error);
        dishGrid.innerHTML = `<p>Error al cargar los platos: ${error.message}</p>`;
    }
}


/**
 * Crea las tarjetas HTML y les añade el evento click para abrir la modal.
 */
function renderMenu(meals) {
    let htmlContent = '';
    
    const minPrice = 8.00;
    const maxPrice = 18.00;
    const fixedDescription = "Haz clic en la tarjeta para ver las instrucciones y los ingredientes completos.";


    meals.forEach(meal => {
        
        const randomPrice = Math.random() * (maxPrice - minPrice) + minPrice;
        const uniquePrice = parseFloat(randomPrice.toFixed(2));

        const mealId = meal.idMeal;
        const mealTitle = meal.strMeal;
        const mealImage = meal.strMealThumb;
        
        loadedDishes[mealId] = { 
            id: mealId, 
            title: mealTitle, 
            price: uniquePrice, 
            image: mealImage
        };

        // 🛑 AÑADIMOS data-dish-id y la clase 'clickable-dish' para manejar el click
        htmlContent += `
            <div class="dish-card clickable-dish" data-dish-id="${mealId}"> 
                <img src="${mealImage}" alt="${mealTitle}">
                <div class="dish-info">
                    <h3>${mealTitle}</h3>
                    <p>${fixedDescription}</p>
                </div>
                <div class="dish-actions">
                    <span class="price">${uniquePrice.toFixed(2)}$</span>
                    <button class="add-button" data-dish-id="${mealId}">Agregar al Carrito</button>
                </div>
            </div>
        `;
    });
    
    dishGrid.innerHTML = htmlContent;


    // 🛑 NUEVO: Evento para abrir la modal al hacer clic en cualquier parte de la tarjeta
    document.querySelectorAll('.clickable-dish').forEach(card => {
        card.addEventListener('click', (e) => {
            // Previene que el evento se propague si el clic fue en el botón del carrito
            if (e.target.classList.contains('add-button')) {
                return;
            }
            const dishId = e.currentTarget.dataset.dishId;
            openDishModal(dishId);
        });
    });

    // Evento para agregar al carrito (solo el botón dentro de la tarjeta)
    document.querySelectorAll('.add-button').forEach(button => {
        button.addEventListener('click', (e) => {
            const dishId = e.target.dataset.dishId;
            addToCart(dishId);
        });
    });
}

// =======================================================
// 4. LÓGICA DE LA VENTANA MODAL (NUEVA)
// =======================================================

/**
 * Hace la segunda llamada a la API (lookup) y rellena la modal.
 * @param {string} dishId - El ID del plato a buscar.
 */
async function openDishModal(dishId) {
    const localDish = loadedDishes[dishId];
    if (!localDish) return;
    
    currentDishIdInModal = dishId;
    
    // Muestra la modal con datos de carga mientras se hace la segunda llamada
    modalDishName.textContent = `Cargando detalles de ${localDish.title}...`;
    modalDishImage.src = localDish.image;
    modalDishPrice.textContent = `${localDish.price.toFixed(2)}$`;
    modalDishDescription.textContent = 'Buscando instrucciones...';
    modalIngredientsList.innerHTML = '<li>Cargando ingredientes...</li>';
    dishModal.style.display = 'flex'; // Abre la modal

    try {
        const response = await fetch(LOOKUP_URL + dishId);
        const data = await response.json();
        const mealDetails = data.meals ? data.meals[0] : null;

        if (mealDetails) {
            // Rellenar la modal con la información COMPLETA
            modalDishName.textContent = mealDetails.strMeal;
            modalDishDescription.textContent = mealDetails.strInstructions;
            
            // Rellenar los ingredientes (TheMealDB los lista como strIngredient1, strMeasure1, etc.)
            let ingredientsHTML = '';
            for (let i = 1; i <= 20; i++) {
                const ingredient = mealDetails[`strIngredient${i}`];
                const measure = mealDetails[`strMeasure${i}`];

                if (ingredient && ingredient.trim() !== "") {
                    ingredientsHTML += `<li>${measure} - ${ingredient}</li>`;
                }
            }
            modalIngredientsList.innerHTML = ingredientsHTML;

        } else {
            modalDishDescription.textContent = "No se encontraron detalles completos para este plato.";
            modalIngredientsList.innerHTML = '';
        }

    } catch (error) {
        console.error("Error al obtener detalles del plato:", error);
        modalDishDescription.textContent = "Error de conexión al obtener detalles.";
    }
}

/**
 * Cierra la ventana modal.
 */
function closeDishModal() {
    dishModal.style.display = 'none'; 
    currentDishIdInModal = null;
}

// Eventos de la Modal
closeButton.addEventListener('click', closeDishModal);
window.addEventListener('click', (event) => {
    if (event.target === dishModal) {
        closeDishModal();
    }
});

// Evento para el botón "Agregar al Carrito" dentro de la modal
modalAddToCartButton.addEventListener('click', () => {
    if (currentDishIdInModal) {
        addToCart(currentDishIdInModal);
        closeDishModal();
    }
});


// =======================================================
// 5. LÓGICA DEL CARRITO DE COMPRAS (Mantenida)
// =======================================================

function addToCart(dishId) {
    const dish = loadedDishes[dishId];
    
    const existingItem = shoppingCart.find(item => item.id === dishId);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        shoppingCart.push({
            id: dishId,
            title: dish.title,
            price: dish.price,
            quantity: 1
        });
    }
    updateCartDisplay();
}

function updateCartDisplay() {
    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (shoppingCart.length === 0) {
        cartItemsContainer.innerHTML = '<p>El carrito está vacío.</p>';
    } else {
        shoppingCart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;

            const cartItemDiv = document.createElement('div');
            cartItemDiv.className = 'cart-item';
            cartItemDiv.innerHTML = `
                <span>${item.quantity}x ${item.title}</span>
                <span>${itemTotal.toFixed(2)}$</span>
            `;
            cartItemsContainer.appendChild(cartItemDiv);
        });
    }

    cartTotalElement.textContent = `${total.toFixed(2)}$`;
}

checkoutButton.addEventListener('click', () => {
    if (shoppingCart.length > 0) {
        alert(`Pedido de ${cartTotalElement.textContent}$ realizado con éxito!`);
        shoppingCart = []; 
        updateCartDisplay();
    } else {
        alert('Agrega platos a tu carrito antes de pagar.');
    }
});

// =======================================================
// 6. INICIO DE LA APLICACIÓN
// =======================================================

async function init() {
    await fetchCategories();
}

// Inicia el proceso de carga del menú
init();