// ELEMENTOS
const tablaHistorialContainer = document.getElementById("tablaHistorial");
const exportTxtBtn = document.getElementById("exportTxt");
const exportPDFBtn = document.getElementById("exportPDF");

// === Utilidades ===
function obtenerHistorial() {
  return JSON.parse(localStorage.getItem("historialTurnos")) || [];
}
function guardarHistorial(historial) {
  localStorage.setItem("historialTurnos", JSON.stringify(historial));
}

function turnoAFecha(turno) {
  const diasOrden = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
  const diaIndex = diasOrden.indexOf(turno.dia);
  if(diaIndex === -1) return null;
  const fecha = new Date();
  const hoyIndex = fecha.getDay() -1;
  const diffDias = diaIndex - hoyIndex;
  fecha.setDate(fecha.getDate() + diffDias);
  const [hora, minuto] = turno.hora.split(":").map(Number);
  fecha.setHours(hora, minuto, 0, 0);
  return fecha;
}

function getSemanaDelAnio(fecha) {
  const date = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  date.setHours(0,0,0,0);
  date.setDate(date.getDate() + 4 - (date.getDay()||7));
  const yearStart = new Date(date.getFullYear(),0,1);
  return Math.ceil((((date - yearStart) / 86400000) + 1)/7);
}

// === Render historial por semana ===
function renderHistorialPorSemana() {
  const historial = obtenerHistorial();
  if(historial.length === 0) {
    tablaHistorialContainer.innerHTML = "<p class='text-gray-500'>No hay turnos en el historial.</p>";
    return;
  }

  // Agrupar por semana
  const semanas = {};
  historial.forEach((t, index) => {
    const fecha = turnoAFecha(t);
    if(!fecha) return;
    const semana = getSemanaDelAnio(fecha);
    if(!semanas[semana]) semanas[semana] = [];
    semanas[semana].push({...t, fecha, indexGlobal: index});
  });

  // Render
  tablaHistorialContainer.innerHTML = "";

  Object.keys(semanas).sort((a,b)=>a-b).forEach(semanaNum => {
    const divSemana = document.createElement("div");
    divSemana.className = "mb-6 border p-3 rounded shadow";

    const turnosSemana = semanas[semanaNum];
    const primeraFecha = turnosSemana[0].fecha.toLocaleDateString();
    const ultimaFecha = turnosSemana[turnosSemana.length-1].fecha.toLocaleDateString();

    const encabezado = document.createElement("h3");
    encabezado.className = "font-bold mb-2";
    encabezado.textContent = `Semana ${semanaNum} (${primeraFecha} - ${ultimaFecha})`;
    divSemana.appendChild(encabezado);

    const tabla = document.createElement("table");
    tabla.className = "w-full border-collapse";
    tabla.innerHTML = `
      <thead>
        <tr>
          <th class="border p-2">Empresa</th>
          <th class="border p-2">Día</th>
          <th class="border p-2">Hora</th>
          <th class="border p-2">Cliente</th>
          <th class="border p-2">Productos</th>
          <th class="border p-2">Asistencia</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = tabla.querySelector("tbody");

    turnosSemana.forEach(t => {
      const fila = document.createElement("tr");
      fila.innerHTML = `
        <td class="border p-2">${t.empresa}</td>
        <td class="border p-2">${t.dia}</td>
        <td class="border p-2">${t.hora}</td>
        <td class="border p-2">${t.nombrePersona}</td>
        <td class="border p-2">${t.productos.map(p=>`${p.nombre} (${p.capacidad}, ${p.color})`).join(", ")}</td>
        <td class="border p-2">
          <select class="asistencia-select border rounded px-2 py-1" data-index="${t.indexGlobal}">
            <option value="pendiente" ${!t.asistencia || t.asistencia==="pendiente" ? "selected":""}>Pendiente</option>
            <option value="asistio" ${t.asistencia==="asistió" ? "selected":""}>Asistió</option>
            <option value="noAsistio" ${t.asistencia==="no asistió" ? "selected":""}>No asistió</option>
          </select>
        </td>
      `;
      tbody.appendChild(fila);
    });

    divSemana.appendChild(tabla);
    tablaHistorialContainer.appendChild(divSemana);
  });

  // Agregar event listeners a los selects
  document.querySelectorAll(".asistencia-select").forEach(sel => {
    sel.addEventListener("change", () => {
      const index = parseInt(sel.dataset.index);
      marcarAsistenciaHistorial(index, sel.value);
    });
  });
}

// === Marcar asistencia ===
function marcarAsistenciaHistorial(indexGlobal, estado) {
  const historial = obtenerHistorial();
  const turno = historial[indexGlobal];
  if(!turno) return;

  if (estado === "noAsistio") {
    let stock = JSON.parse(localStorage.getItem("stock")) || [];
    turno.productos.forEach(p => {
      const item = stock.find(s => s.nombre === p.nombre && s.capacidad === p.capacidad && s.color === p.color);
      if(item) item.cantidad += 1;
      else stock.push({...p, cantidad: 1});
    });
    localStorage.setItem("stock", JSON.stringify(stock));
  }

  turno.asistencia = estado === "asistio" ? "asistió" : (estado==="noAsistio" ? "no asistió" : "pendiente");
  historial[indexGlobal] = turno;
  guardarHistorial(historial);
  renderHistorialPorSemana();
}

// === Exportar TXT ===
function exportarHistorialTXT() {
  const historial = obtenerHistorial();
  let contenido = "📋 HISTORIAL DE TURNOS\n---------------------\n";
  historial.forEach(t => {
    contenido += `${t.dia} ${t.hora} - ${t.nombrePersona} (${t.empresa})\nProductos: ${t.productos.map(p => `${p.nombre} (${p.capacidad}, ${p.color})`).join(", ")}\nAsistencia: ${t.asistencia || "pendiente"}\n\n`;
  });
  const blob = new Blob([contenido], {type:"text/plain"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "historial_turnos.txt";
  a.click();
}

// === Exportar PDF usando jsPDF ===
function exportarHistorialPDF() {
  const historial = obtenerHistorial();
  if(historial.length === 0) return;
  const doc = new jsPDF();
  let y = 10;
  historial.forEach((t)=>{
    const texto = `${t.dia} ${t.hora} - ${t.nombrePersona} (${t.empresa}) - ${t.asistencia || "pendiente"}\nProductos: ${t.productos.map(p=>`${p.nombre} (${p.capacidad}, ${p.color})`).join(", ")}`;
    doc.text(texto, 10, y);
    y += 10 + t.productos.length;
    if(y > 280){ doc.addPage(); y = 10; }
  });
  doc.save("historial_turnos.pdf");
}

// === Inicializar ===
document.addEventListener("DOMContentLoaded", () => {
  renderHistorialPorSemana();
});

exportTxtBtn.addEventListener("click", exportarHistorialTXT);
exportPDFBtn.addEventListener("click", exportarHistorialPDF);