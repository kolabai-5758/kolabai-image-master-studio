const $ = (id) => document.getElementById(id);
let mode = "text";
let resultUrl = null;
let referenceUrl = null;

const setMessage = (text, type = "") => {
  $("message").textContent = text;
  $("message").className = `message ${type}`;
};

async function checkServer() {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) throw new Error("Server belum siap");
    const data = await response.json();
    $("connectionText").textContent = "Backend terhubung";
    document.querySelector(".status i").style.background = "#42d6b1";
    $("modelName").textContent = data.model || "Gemini Image Connector";
    setMessage("Backend aktif. Siap menerima instruksi kreatif.", "success");
  } catch {
    $("connectionText").textContent = "Backend belum terhubung";
    setMessage("Jalankan server Node.js untuk mengaktifkan koneksi Gemini.", "");
  }
}

document.querySelectorAll(".segment").forEach(button => {
  button.addEventListener("click", () => {
    mode = button.dataset.mode;
    document.querySelectorAll(".segment").forEach(item => item.classList.toggle("active", item === button));
    $("modeHint").textContent = mode === "edit"
      ? "Mode edit memerlukan gambar referensi. Instruksikan bagian yang ingin diubah."
      : "Tambahkan gambar jika ingin menjadikannya referensi visual.";
    $("generateLabel").textContent = mode === "edit" ? "Edit Reference Image" : "Generate Image";
  });
});

$("prompt").addEventListener("input", () => {
  $("charCount").textContent = `${$("prompt").value.length} / 4000`;
});

$("reference").addEventListener("change", event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    setMessage("Ukuran gambar maksimal 8 MB.", "error");
    event.target.value = "";
    return;
  }
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    setMessage("Format yang didukung: PNG, JPG, WEBP.", "error");
    event.target.value = "";
    return;
  }
  if (referenceUrl) URL.revokeObjectURL(referenceUrl);
  referenceUrl = URL.createObjectURL(file);
  $("referencePreview").src = referenceUrl;
  $("referencePreviewWrap").hidden = false;
  $("uploadBox").style.display = "none";
  if (mode === "text") setMessage("Gambar referensi siap digunakan jika diperlukan.", "success");
});

$("removeReference").addEventListener("click", () => {
  $("reference").value = "";
  $("referencePreviewWrap").hidden = true;
  $("uploadBox").style.display = "flex";
  if (referenceUrl) URL.revokeObjectURL(referenceUrl);
  referenceUrl = null;
});

$("generate").addEventListener("click", async () => {
  const prompt = $("prompt").value.trim();
  if (!prompt) return setMessage("Tulis deskripsi visual terlebih dahulu.", "error");
  if (mode === "edit" && !$("reference").files[0]) return setMessage("Mode Image to Image memerlukan gambar referensi.", "error");

  const form = new FormData();
  form.append("prompt", prompt);
  form.append("mode", mode);
  form.append("style", $("style").value);
  form.append("ratio", $("ratio").value);
  form.append("quality", $("quality").value);
  if ($("reference").files[0]) form.append("reference", $("reference").files[0]);

  $("generate").disabled = true;
  $("generateLabel").textContent = "Sedang memproses...";
  $("emptyState").hidden = true;
  $("resultImage").hidden = true;
  $("loadingState").hidden = false;
  $("download").disabled = true;
  setMessage("Mengirim instruksi ke Gemini melalui backend...", "");

  try {
    const response = await fetch("/api/generate", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Gagal membuat gambar.");
    resultUrl = data.image;
    $("resultImage").src = resultUrl;
    $("resultImage").hidden = false;
    $("loadingState").hidden = true;
    $("download").disabled = false;
    $("modelName").textContent = data.model || "Gemini Image Connector";
    setMessage(data.note || "Gambar berhasil dibuat. Periksa hasil sebelum digunakan.", "success");
  } catch (error) {
    $("loadingState").hidden = true;
    $("emptyState").hidden = false;
    setMessage(error.message || "Terjadi kesalahan. Coba kembali.", "error");
  } finally {
    $("generate").disabled = false;
    $("generateLabel").textContent = mode === "edit" ? "Edit Reference Image" : "Generate Image";
  }
});

$("download").addEventListener("click", () => {
  if (!resultUrl) return;
  const link = document.createElement("a");
  link.href = resultUrl;
  link.download = `kolabai-creation-${Date.now()}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
});

checkServer();
