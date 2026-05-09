// Variable global para guardar las skins encontradas
let skinsGlobal = [];

// 1. Escuchar cuando el usuario sube un archivo (Usando el ID correcto)
document.getElementById("fileInput").addEventListener("change", function(event) {
  var file = event.target.files[0];
  
  if (file) {
    // Validar que el archivo termine estrictamente en .mbw
    if (!file.name.toLowerCase().endsWith('.mbw')) {
      alert("Error: Solo se aceptan archivos de mundo de Mine Blocks (.mbw)");
      event.target.value = ""; 
      return;
    }

    document.getElementById("results").innerHTML = "<em>Procesando archivo...</em>";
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
  for (var a = 0, b = encodedString.length; a < b; ) {
    var c = a++;
    var characterCode = encodedString.charCodeAt(c) - (c * 5 % 33 + 1);
    decodedString += String.fromCodePoint(characterCode);
  }

  var worldData = null;
  try {
    worldData = JSON.parse(decodedString);
  } catch (error) {
    try {
      worldData = JSON.parse(encodedString);
    } catch (err2) {
      document.getElementById("results").innerHTML = "<strong style='color:red;'>Error: El archivo no es válido o está corrupto.</strong>";
      return;
    }
  }

  extraerSpawnskins(worldData);
}

// 3. Extraer las skins únicas y mostrarlas
function extraerSpawnskins(data) {
  var resultsDiv = document.getElementById("results");
  skinsGlobal = []; 
  
  var skinsProcesadas = new Set(); 
  var gruposMobs = [data.mobs1, data.mobs2, data.mobs3];

  gruposMobs.forEach(function(grupo) {
    if (grupo) {
      for (var key in grupo) {
        var mob = grupo[key];
        if (mob.type === "spawnskin" && mob.skin) {
          if (!skinsProcesadas.has(mob.skin)) {
            skinsProcesadas.add(mob.skin); 
            skinsGlobal.push({
              name: mob.name || "Sin nombre",
              skinId: mob.skin
            });
          }
        }
      }
    }
  });

  if (skinsGlobal.length > 0) {
    var html = "<h3>Spawnskins encontradas (" + skinsGlobal.length + " únicas):</h3>";
    html += "<button class='mass-download-btn' onclick='descargarTodas()'>Descargar TODAS (" + skinsGlobal.length + " skins)</button>";
    html += "<ul>";
    
    skinsGlobal.forEach(function(skin) {
      var skinUrl = "https://mineblocks.com/1/skin/" + skin.skinId;
      var imageUrl = "https://mineblocks.com/1/skins/" + skin.skinId + ".png";
      
      html += "<li class='skin-item'>";
      html += "  <img src='" + imageUrl + "' alt='Skin " + skin.skinId + "' class='skin-preview' onerror='this.style.display=\"none\"'>";
      html += "  <div class='skin-info'>";
      html += "    <strong>Nombre:</strong> " + skin.name + "<br>";
      html += "    <strong>Skin ID:</strong> " + skin.skinId + "<br>";
      html += "    <a href='" + skinUrl + "' target='_blank'>Ver en página oficial</a><br>";
      html += "    <button class='download-btn' onclick='procesarYDescargarSkin(\"" + skin.skinId + "\", \"" + imageUrl + "\")'>Descargar (Sin Fondo)</button>";
      html += "  </div>";
      html += "</li>";
    });
    
    html += "</ul>";
    resultsDiv.innerHTML = html;
  } else {
    resultsDiv.innerHTML = "<em>No se encontraron spawnskins en este archivo.</em>";
  }
}

// 4. Descarga masiva
async function descargarTodas() {
  if (skinsGlobal.length === 0) return;
  
  var confirmacion = confirm("Vas a descargar " + skinsGlobal.length + " imágenes. Asegúrate de permitir las descargas múltiples en tu navegador. ¿Continuar?");
  if (!confirmacion) return;

  for (var i = 0; i < skinsGlobal.length; i++) {
    var skin = skinsGlobal[i];
    var imageUrl = "https://mineblocks.com/1/skins/" + skin.skinId + ".png";
    
    await procesarYDescargarSkin(skin.skinId, imageUrl);
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  
  alert("¡Descargas masivas finalizadas!");
}

// 5. Procesar la imagen: Tamaño original + Borrado de fondo
function procesarYDescargarSkin(skinId, imageUrl) {
  return new Promise((resolve) => {
    var img = new Image();
    img.crossOrigin = "Anonymous"; 
    
    img.onload = function() {
      var canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      var ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      
      ctx.drawImage(img, 0, 0);
      
      var imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      var data = imageData.data;
      
      var bgR = data[0];
      var bgG = data[1];
      var bgB = data[2];
      
      for (var i = 0; i < data.length; i += 4) {
        var r = data[i];
        var g = data[i + 1];
        var b = data[i + 2];
        
        if (r === bgR && g === bgG && b === bgB) {
          data[i + 3] = 0; 
        }
      }
      
      ctx.putImageData(imageData, 0, 0);
      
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
        resolve(); 
      }, 'image/png');
    };
    
    img.onerror = function() {
      console.error("No se pudo cargar la skin: " + skinId);
      resolve(); 
    };
    
    img.src = imageUrl + "?t=" + new Date().getTime();
  });
}