// Variable global para guardar las skins encontradas
let skinsGlobal = [];

// 1. Escuchar cuando el usuario sube un archivo
document.getElementById("skin-upload-input").addEventListener("change", function(event) {
  var file = event.target.files[0];
  
  if (file) {
    // Validar que el archivo termine estrictamente en .mbw
    if (!file.name.toLowerCase().endsWith('.mbw')) {
      alert("Error: Solo se aceptan archivos de mundo de Mine Blocks (.mbw)");
      event.target.value = ""; // Limpia el input para que no se quede atascado
      return;
    }

    document.getElementById("loaded-skins-list").innerHTML = "<em style='color: white;'>Procesando archivo...</em>";
    var reader = new FileReader();
    reader.readAsText(file);
    
    reader.onload = function(e) {
      var fileContent = e.target.result;
      procesarArchivo(fileContent);
    };
  }
});

// 2. Decodificar el archivo .mbw
function procesarArchivo(encodedString) {
  var decodedString = "";
  
  // Algoritmo de decodificación original de Mine Blocks
  for (var a = 0, b = encodedString.length; a < b; ) {
    var c = a++;
    var characterCode = encodedString.charCodeAt(c) - (c * 5 % 33 + 1);
    decodedString += String.fromCodePoint(characterCode);
  }

  var worldData = null;

  // Intentar parsear el archivo
  try {
    worldData = JSON.parse(decodedString);
  } catch (error) {
    try {
      worldData = JSON.parse(encodedString);
    } catch (err2) {
      document.getElementById("loaded-skins-list").innerHTML = "<strong style='color:#ff6b6b;'>Error: El archivo no es válido o está corrupto.</strong>";
      return;
    }
  }

  extraerSpawnskins(worldData);
}

// 3. Extraer las skins únicas y mostrarlas en la UI
function extraerSpawnskins(data) {
  var resultsDiv = document.getElementById("loaded-skins-list");
  skinsGlobal = []; // Reiniciamos la lista
  
  // Set para llevar un registro de las IDs únicas que ya procesamos
  var skinsProcesadas = new Set(); 

  var gruposMobs = [data.mobs1, data.mobs2, data.mobs3];

  gruposMobs.forEach(function(grupo) {
    if (grupo) {
      for (var key in grupo) {
        var mob = grupo[key];
        if (mob.type === "spawnskin" && mob.skin) {
          
          // Solo agregamos la skin si su ID no está en el Set
          if (!skinsProcesadas.has(mob.skin)) {
            skinsProcesadas.add(mob.skin); // Registramos la ID
            
            skinsGlobal.push({
              name: mob.name || "Sin nombre",
              skinId: mob.skin
            });
          }
          
        }
      }
    }
  });

  // 4. Construir la lista HTML en la barra lateral
  if (skinsGlobal.length > 0) {
    var html = "<div style='color: white; margin-bottom: 5px;'>Skins únicas: " + skinsGlobal.length + "</div>";
    
    // Botón de descarga masiva
    html += "<button onclick='descargarTodas()' style='width: 100%; background: #e67e22; color: white; border: 2px solid #d35400; padding: 6px; cursor: pointer; font-weight: bold; margin-bottom: 10px; border-radius: 3px;'>📥 Descargar TODAS</button>";
    
    skinsGlobal.forEach(function(skin) {
      var skinUrl = "https://mineblocks.com/1/skin/" + skin.skinId;
      var imageUrl = "https://mineblocks.com/1/skins/" + skin.skinId + ".png";
      
      html += "<div style='background: #B0B0B0; border: 2px solid #555; padding: 5px; border-radius: 3px; display: flex; flex-direction: column; gap: 5px;'>";
      html += "  <div style='display: flex; align-items: center; gap: 8px;'>";
      html += "    <img src='" + imageUrl + "' alt='Skin' style='width: 32px; image-rendering: pixelated; border: 1px solid #777;' onerror='this.style.display=\"none\"'>";
      html += "    <div style='font-size: 11px; line-height: 1.2; word-break: break-all;'>";
      html += "      <strong>" + skin.name + "</strong><br>";
      html += "      ID: " + skin.skinId;
      html += "    </div>";
      html += "  </div>";
      html += "  <div style='display: flex; gap: 5px;'>";
      html += "    <button onclick='window.open(\"" + skinUrl + "\", \"_blank\")' style='flex: 1; font-size: 10px; padding: 4px; cursor: pointer;'>🌐 Ver</button>";
      html += "    <button onclick='procesarYDescargarSkin(\"" + skin.skinId + "\", \"" + imageUrl + "\")' style='flex: 1; font-size: 10px; padding: 4px; background: #2ecc71; color: white; border: 1px solid #27ae60; cursor: pointer;'>⬇️ Bajar</button>";
      html += "  </div>";
      html += "</div>";
    });
    
    resultsDiv.innerHTML = html;
  } else {
    resultsDiv.innerHTML = "<em style='color: white;'>No se encontraron spawnskins.</em>";
  }
}

// 5. Función para descarga masiva automatizada
async function descargarTodas() {
  if (skinsGlobal.length === 0) return;
  
  var confirmacion = confirm("Vas a descargar " + skinsGlobal.length + " imágenes. Asegúrate de permitir las descargas múltiples en tu navegador. ¿Continuar?");
  if (!confirmacion) return;

  for (var i = 0; i < skinsGlobal.length; i++) {
    var skin = skinsGlobal[i];
    var imageUrl = "https://mineblocks.com/1/skins/" + skin.skinId + ".png";
    
    await procesarYDescargarSkin(skin.skinId, imageUrl);
    
    // Esperar 300 milisegundos entre cada descarga para no saturar el navegador
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  
  alert("¡Descargas masivas finalizadas!");
}

// 6. Procesar la imagen: Tamaño original + Borrado de fondo
function procesarYDescargarSkin(skinId, imageUrl) {
  return new Promise((resolve) => {
    var img = new Image();
    img.crossOrigin = "Anonymous"; 
    
    img.onload = function() {
      var canvas = document.createElement('canvas');
      
      // Mantenemos el tamaño ORIGINAL de la imagen (Sin recortes)
      canvas.width = img.width;
      canvas.height = img.height;
      var ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      
      // Dibujar la imagen completa en el lienzo
      ctx.drawImage(img, 0, 0);
      
      // Extraer los datos de TODOS los píxeles
      var imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      var data = imageData.data;
      
      // Tomar el color del primer píxel (arriba a la izquierda) como referencia del "fondo"
      var bgR = data[0];
      var bgG = data[1];
      var bgB = data[2];
      
      // Escanear toda la imagen y borrar (volver transparente) ese color
      for (var i = 0; i < data.length; i += 4) {
        var r = data[i];
        var g = data[i + 1];
        var b = data[i + 2];
        
        if (r === bgR && g === bgG && b === bgB) {
          data[i + 3] = 0; // Transparencia al máximo (0)
        }
      }
      
      // Volver a colocar los píxeles procesados
      ctx.putImageData(imageData, 0, 0);
      
      // Generar el archivo y descargar
      canvas.toBlob(function(blob) {
        if (blob) {
          var url = URL.createObjectURL(blob);
          var link = document.createElement("a");
          link.href = url;
          link.download = skinId + ".png"; 
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }
        resolve(); // Termina esta descarga
      }, 'image/png');
    };
    
    img.onerror = function() {
      console.error("No se pudo cargar la skin: " + skinId);
      resolve(); // Resolvemos de todos modos para que no se trabe la descarga masiva
    };
    
    img.src = imageUrl + "?t=" + new Date().getTime();
  });
}