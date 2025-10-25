// ELEMENTOS
const empresaInput = document.getElementById("empresa");
const diaInput = document.getElementById("dia");
const horaInput = document.getElementById("hora");
const nombrePersonaInput = document.getElementById("nombrePersona");
const agregarTurnoBtn = document.getElementById("agregarTurno");

const productoNombre = document.getElementById("productoNombre");
const productoCapacidad = document.getElementById("productoCapacidad");
const productoColor = document.getElementById("productoColor");
const agregarProductoBtn = document.getElementById("agregarProducto");
const listaProductos = document.getElementById("listaProductos");

const tablaTurnos = document.getElementById("tabla-turnos");

let productosSeleccionados = [];
let indiceEditando = null;

// === LocalStorage ===
function obtenerTurnos() {
  return JSON.parse(localStorage.getItem("turnos")) || [];
}
function guardarTurnos(turnos) {
  localStorage.setItem("turnos", JSON.stringify(turnos));
}

function obtenerStock() {
  return JSON.parse(localStorage.getItem("stock")) || [];
}
function guardarStock(stock) {
  localStorage.setItem("stock", JSON.stringify(stock));
}

function obtenerHistorial() {
  return JSON.parse(localStorage.getItem("historialTurnos")) || [];
}
function guardarHistorial(historial) {
  localStorage.setItem("historialTurnos", JSON.stringify(historial));
}

// === Generar horas 10:00 a 18:00 cada 15 min ===
function generarHoras() {
  for (let h = 10; h <= 18; h++) {
    for (let m = 0; m < 60; m += 15) {
      if (h === 18 && m > 0) continue;
      const hh = h.toString().padStart(2, "0");
      const mm = m.toString().padStart(2, "0");
      const option = document.createElement("option");
      option.value = `${hh}:${mm}`;
      option.textContent = `${hh}:${mm}`;
      horaInput.appendChild(option);
    }
  }
}

// === Actualizar selects de productos según stock disponible ===
function actualizarProductosDisponibles() {
  const stock = obtenerStock();
  productoNombre.innerHTML = `<option value="">Seleccionar producto</option>`;
  const nombresUnicos = [...new Set(stock.filter(p => p.cantidad > 0).map(p => p.nombre))];
  nombresUnicos.forEach(n => {
    const opt = document.createElement("option");
    opt.value = n;
    opt.textContent = n;
    productoNombre.appendChild(opt);
  });
  productoCapacidad.innerHTML = `<option value="">Seleccionar capacidad</option>`;
  productoColor.innerHTML = `<option value="">Seleccionar color</option>`;
}

// === Actualizar capacidades según producto ===
productoNombre.addEventListener("change", () => {
  const stock = obtenerStock();
  const nombre = productoNombre.value;
  productoCapacidad.innerHTML = `<option value="">Seleccionar capacidad</option>`;
  productoColor.innerHTML = `<option value="">Seleccionar color</option>`;
  if (!nombre) return;
  const capacidades = [...new Set(stock.filter(p => p.nombre === nombre && p.cantidad>0).map(p => p.capacidad))];
  capacidades.forEach(c => {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = c;
    productoCapacidad.appendChild(opt);
  });
});

// === Actualizar colores según producto y capacidad ===
productoCapacidad.addEventListener("change", () => {
  const stock = obtenerStock();
  const nombre = productoNombre.value;
  const capacidad = productoCapacidad.value;
  productoColor.innerHTML = `<option value="">Seleccionar color</option>`;
  if (!nombre || !capacidad) return;
  const colores = [...new Set(stock.filter(p => p.nombre === nombre && p.capacidad === capacidad && p.cantidad>0).map(p => p.color))];
  colores.forEach(col => {
    const opt = document.createElement("option");
    opt.value = col;
    opt.textContent = col;
    productoColor.appendChild(opt);
  });
});

// === Renderizar lista de productos en formulario ===
function renderListaProductos() {
  listaProductos.innerHTML = "";
  productosSeleccionados.forEach((p, i) => {
    const li = document.createElement("li");
    li.className = "flex justify-between items-center p-1 border-b";
    li.innerHTML = `${p.nombre} (${p.capacidad}, ${p.color}) 
      <button onclick="eliminarProducto(${i})" class="text-red-600 hover:underline">Eliminar</button>`;
    listaProductos.appendChild(li);
  });
}

// === Agregar producto al turno ===
agregarProductoBtn.addEventListener("click", () => {
  const nombre = productoNombre.value;
  const capacidad = productoCapacidad.value;
  const color = productoColor.value;

  if (!nombre || !capacidad || !color) {
    alert("Completa todos los campos del producto.");
    return;
  }

  productosSeleccionados.push({ nombre, capacidad, color });
  renderListaProductos();

  // Limpiar selección
  productoNombre.value = "";
  productoCapacidad.innerHTML = `<option value="">Seleccionar capacidad</option>`;
  productoColor.innerHTML = `<option value="">Seleccionar color</option>`;
});

// === Eliminar producto de la lista ===
function eliminarProducto(i) {
  productosSeleccionados.splice(i, 1);
  renderListaProductos();
}

// === Agregar/Editar turno ===
function agregarTurno() {
  const empresa = empresaInput.value;
  const dia = diaInput.value;
  const hora = horaInput.value;
  const nombrePersona = nombrePersonaInput.value.trim();

  if (!empresa || !dia || !hora || !nombrePersona || productosSeleccionados.length === 0) {
    alert("Completa todos los campos y agrega al menos un producto.");
    return;
  }

  let turnos = obtenerTurnos();
  let stock = obtenerStock();
  let historial = obtenerHistorial();

  // Si estamos editando, devolver productos originales al stock
  if (indiceEditando !== null) {
    const turnoOriginal = turnos[indiceEditando];
    turnoOriginal.productos.forEach(p => {
      const item = stock.find(s => s.nombre === p.nombre && s.capacidad === p.capacidad && s.color === p.color);
      if (item) {
        item.cantidad += 1;
      } else {
        stock.push({ ...p, cantidad: 1 });
      }
    });
  }

  // Descontar del stock las nuevas selecciones
  productosSeleccionados.forEach(p => {
    const item = stock.find(s => s.nombre === p.nombre && s.capacidad === p.capacidad && s.color === p.color);
    if (item) item.cantidad -= 1;
  });

  // Crear objeto turno
  const turno = {
    empresa,
    dia,
    hora,
    nombrePersona,
    productos: [...productosSeleccionados],
    asistencia: "pendiente"
  };

  if (indiceEditando === null) {
    turnos.push(turno);
  } else {
    turnos[indiceEditando] = turno;
    indiceEditando = null;
    agregarTurnoBtn.textContent = "Agregar Turno";
  }

  // Guardar todo
  guardarTurnos(turnos);
  guardarStock(stock);
  historial.push(turno);
  guardarHistorial(historial);

  limpiarFormulario();
  actualizarProductosDisponibles();
  renderTurnos();
}

// === Limpiar formulario ===
function limpiarFormulario() {
  empresaInput.value = "";
  diaInput.value = "";
  horaInput.value = "";
  nombrePersonaInput.value = "";
  productosSeleccionados = [];
  renderListaProductos();
}

// === Renderizar tabla de turnos ===
function renderTurnos() {
  const turnos = obtenerTurnos();

  tablaTurnos.innerHTML = "";
  if(turnos.length === 0){
    tablaTurnos.innerHTML = `<tr><td colspan="6" class="p-3 text-center text-gray-500">No hay turnos activos.</td></tr>`;
    return;
  }

  turnos.forEach((t,i)=>{
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td class="border p-2">${t.empresa}</td>
      <td class="border p-2">${t.dia}</td>
      <td class="border p-2">${t.hora}</td>
      <td class="border p-2">${t.nombrePersona}</td>
      <td class="border p-2">${t.productos.map(p=>`${p.nombre} (${p.capacidad}, ${p.color})`).join(", ")}</td>
      <td class="border p-2">
        <button class="text-blue-600 hover:underline" onclick="editarTurno(${i})">Editar</button>
        <button class="text-red-600 hover:underline" onclick="eliminarTurno(${i})">Eliminar</button>
      </td>
    `;
    tablaTurnos.appendChild(fila);
  });
}

// === Editar turno ===
function editarTurno(i){
  const turnos = obtenerTurnos();
  const t = turnos[i];
  empresaInput.value = t.empresa;
  diaInput.value = t.dia;
  horaInput.value = t.hora;
  nombrePersonaInput.value = t.nombrePersona;
  productosSeleccionados = [...t.productos];
  renderListaProductos();
  indiceEditando = i;
  agregarTurnoBtn.textContent = "Guardar cambios";
}

// === Eliminar turno ===
function eliminarTurno(i){
  if(!confirm("¿Seguro que querés eliminar este turno?")) return;
  const turnos = obtenerTurnos();
  turnos.splice(i,1);
  guardarTurnos(turnos);
  renderTurnos();
}

// === Inicializar ===
document.addEventListener("DOMContentLoaded", () => {
  generarHoras();
  actualizarProductosDisponibles();
  renderTurnos();
});

agregarTurnoBtn.addEventListener("click", agregarTurno);
