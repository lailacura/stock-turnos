// === ELEMENTOS ===
const nombreSelect = document.getElementById("nombre");
const nombrePersonalizadoInput = document.getElementById("nombrePersonalizado");
const capacidadSelect = document.getElementById("capacidad");
const colorSelect = document.getElementById("color");
const cantidadInput = document.getElementById("cantidad");
const precioInput = document.getElementById("precio");
const agregarBtn = document.getElementById("agregar");
const busquedaInput = document.getElementById("busqueda");
const ordenSelect = document.getElementById("orden");
const tablaStock = document.getElementById("tabla-stock");
const descargarBtn = document.getElementById("descargar");

let indiceEditando = null;

// === LOCAL STORAGE ===
function obtenerStock() {
  const data = localStorage.getItem("stock");
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch (e) {
    console.error("Error al leer localStorage:", e);
    return [];
  }
}

function guardarStock(stock) {
  localStorage.setItem("stock", JSON.stringify(stock));
}

// === RENDER ===
function renderStock() {
  let stock = obtenerStock();
  const filtro = busquedaInput.value.toLowerCase();

  stock = stock.filter((p) =>
    `${p.nombre} ${p.capacidad} ${p.color}`.toLowerCase().includes(filtro)
  );

  const criterio = ordenSelect.value;
  stock.sort((a, b) => {
    if (criterio === "nombre-asc") return a.nombre.localeCompare(b.nombre);
    if (criterio === "nombre-desc") return b.nombre.localeCompare(a.nombre);
    if (criterio === "cantidad-asc") return a.cantidad - b.cantidad;
    if (criterio === "cantidad-desc") return b.cantidad - a.cantidad;
    return 0;
  });

  tablaStock.innerHTML = "";

  if (stock.length === 0) {
    tablaStock.innerHTML = `<tr><td colspan="6" class="p-3 text-center text-gray-500">No hay productos.</td></tr>`;
    return;
  }

  stock.forEach((p, i) => {
    const precioMostrado =
  typeof p.precio === "number" && !isNaN(p.precio)
    ? `$${Math.round(p.precio)}`
    : "—";

    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td class="border p-2">${p.nombre}</td>
      <td class="border p-2">${p.capacidad}</td>
      <td class="border p-2">${p.color}</td>
      <td class="border p-2">${p.cantidad}</td>
      <td class="border p-2">${precioMostrado}</td>
      <td class="border p-2">
        <button class="text-blue-600 hover:underline" onclick="editar(${i})">Editar</button>
        <button class="text-red-600 hover:underline" onclick="eliminar(${i})">Eliminar</button>
      </td>
    `;
    tablaStock.appendChild(fila);
  });
}

// === AGREGAR / EDITAR ===
function agregar() {
  const nombre =
    nombreSelect.value === "otro"
      ? nombrePersonalizadoInput.value.trim()
      : nombreSelect.value;
  const capacidad = capacidadSelect.value;
  const color = colorSelect.value;
  const cantidad = parseInt(cantidadInput.value);
  const precio = parseFloat(precioInput.value);

  if (
    !nombre ||
    !capacidad ||
    !color ||
    isNaN(cantidad) ||
    cantidad < 0 ||
    isNaN(precio) ||
    precio <= 0
  ) {
    alert("Por favor completa todos los campos correctamente.");
    return;
  }

  let stock = obtenerStock();

  if (indiceEditando === null) {
    const duplicado = stock.some(
      (p) =>
        p.nombre.toLowerCase() === nombre.toLowerCase() &&
        p.capacidad === capacidad &&
        p.color === color
    );
    if (duplicado) {
      alert("Ese producto ya existe con esa capacidad y color.");
      return;
    }

    stock.push({ nombre, capacidad, color, cantidad, precio: Number(precio) });
  } else {
    stock[indiceEditando] = {
      nombre,
      capacidad,
      color,
      cantidad,
      precio: Number(precio),
    };
    indiceEditando = null;
    agregarBtn.textContent = "Agregar";
  }

  guardarStock(stock);
  limpiar();
  renderStock();
}

// === LIMPIAR ===
function limpiar() {
  nombreSelect.value = "";
  nombrePersonalizadoInput.value = "";
  nombrePersonalizadoInput.classList.add("hidden");
  capacidadSelect.value = "";
  colorSelect.value = "";
  cantidadInput.value = "";
  precioInput.value = "";
}

// === EDITAR ===
function editar(i) {
  const stock = obtenerStock();
  const p = stock[i];
  nombreSelect.value = p.nombre;
  if (![...nombreSelect.options].some(o => o.value === p.nombre)) {
    nombreSelect.value = "otro";
    nombrePersonalizadoInput.classList.remove("hidden");
    nombrePersonalizadoInput.value = p.nombre;
  }
  capacidadSelect.value = p.capacidad;
  colorSelect.value = p.color;
  cantidadInput.value = p.cantidad;
  precioInput.value = p.precio;
  indiceEditando = i;
  agregarBtn.textContent = "Guardar cambios";
}

// === ELIMINAR ===
function eliminar(i) {
  if (!confirm("¿Seguro que querés eliminar este producto?")) return;
  const stock = obtenerStock();
  stock.splice(i, 1);
  guardarStock(stock);
  renderStock();
}

// === DESCARGAR LISTA ===
function descargarLista() {
  const stock = obtenerStock();
  if (stock.length === 0) {
    alert("No hay productos en el stock para descargar.");
    return;
  }

  const fecha = new Date().toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });

  let texto = `📦 LISTA DE STOCK - ${fecha}\n---------------------------------\n\n`;

  stock.forEach((p) => {
    texto += `${p.nombre} (${p.capacidad}, ${p.color}) $${Math.round(p.precio)}\n`;
  });

  const blob = new Blob([texto], { type: "text/plain;charset=utf-8" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = "stock.txt";
  enlace.click();
}

// === EVENTOS ===
nombreSelect.addEventListener("change", () => {
  if (nombreSelect.value === "otro") {
    nombrePersonalizadoInput.classList.remove("hidden");
  } else {
    nombrePersonalizadoInput.classList.add("hidden");
  }
});

agregarBtn.addEventListener("click", agregar);
busquedaInput.addEventListener("input", renderStock);
ordenSelect.addEventListener("change", renderStock);
descargarBtn.addEventListener("click", descargarLista);
document.addEventListener("DOMContentLoaded", renderStock);
