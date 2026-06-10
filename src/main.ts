
interface DiagramResponse {
  title: string;
  svg: string;
  labels: string[];
  short_explanation: string;
}

const diagramForm = document.getElementById('diagramForm') as HTMLFormElement;
const topicInput = document.getElementById('topicInput') as HTMLInputElement;
const generateBtn = document.getElementById('generateBtn') as HTMLButtonElement;
const btnText = document.getElementById('btnText') as HTMLElement;
const errorMessage = document.getElementById('errorMessage') as HTMLElement;
const resultSection = document.getElementById('resultSection') as HTMLElement;
const svgContainer = document.getElementById('svgContainer') as HTMLElement;
const diagramTitle = document.getElementById('diagramTitle') as HTMLElement;
const diagramExplanation = document.getElementById('diagramExplanation') as HTMLElement;
const labelList = document.getElementById('labelList') as HTMLElement;
const categoryBadge = document.getElementById('categoryBadge') as HTMLElement;
const copyBtnText = document.getElementById('copyBtnText') as HTMLElement;

const downloadSVG = document.getElementById('downloadSVG') as HTMLButtonElement;
const downloadPNG = document.getElementById('downloadPNG') as HTMLButtonElement;
const copyJSON = document.getElementById('copyJSON') as HTMLButtonElement;

const catBtns = document.querySelectorAll('.cat-btn');

let currentCategory = 'biology';
let currentDiagram: DiagramResponse | null = null;

// Initialize
const cached = localStorage.getItem('last_scientific_diagram');
if (cached) {
  try {
    const data = JSON.parse(cached);
    renderDiagram(data);
  } catch (e) {
    console.error('Failed to parse cached diagram');
  }
}

// Category Selection
catBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    catBtns.forEach(b => {
      b.classList.remove('active', 'bg-emerald-50', 'text-emerald-600', 'border-transparent', 'ring-2', 'ring-offset-1', 'ring-blue-100');
      b.classList.add('bg-white', 'border-gray-200', 'text-gray-600');
    });

    btn.classList.add('active', 'bg-emerald-50', 'text-emerald-600', 'border-transparent', 'ring-2', 'ring-offset-1', 'ring-blue-100');
    btn.classList.remove('bg-white', 'border-gray-200', 'text-gray-600');
    currentCategory = (btn as HTMLElement).dataset.cat || 'biology';
    categoryBadge.textContent = currentCategory.charAt(0).toUpperCase() + currentCategory.slice(1);
  });
});

diagramForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const topic = topicInput.value.trim();
  if (!topic) return;

  setLoading(true);
  hideError();

  try {
    const response = await fetch('/api/generate-diagram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, category: currentCategory }),
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || 'Failed to generate diagram');
    }

    const data: DiagramResponse = await response.json();
    renderDiagram(data);
    localStorage.setItem('last_scientific_diagram', JSON.stringify(data));
  } catch (err: any) {
    showError(err.message || 'An unexpected error occurred');
  } finally {
    setLoading(false);
  }
});

function renderDiagram(data: DiagramResponse) {
  currentDiagram = data;
  diagramTitle.textContent = data.title;
  diagramExplanation.textContent = data.short_explanation;
  svgContainer.innerHTML = data.svg;
  
  labelList.innerHTML = '';
  data.labels.forEach((label, idx) => {
    const li = document.createElement('li');
    li.className = 'flex items-center gap-3 text-sm text-gray-600 py-1';
    li.innerHTML = `<div class="w-1.5 h-1.5 rounded-full bg-blue-500"></div><span>${label}</span>`;
    labelList.appendChild(li);
  });

  resultSection.classList.remove('hidden');
  resultSection.scrollIntoView({ behavior: 'smooth' });
}

function setLoading(isLoading: boolean) {
  generateBtn.disabled = isLoading;
  btnText.textContent = isLoading ? 'Generating diagram...' : 'Generate Diagram';
}

function showError(msg: string) {
  errorMessage.querySelector('p')!.textContent = msg;
  errorMessage.classList.remove('hidden');
}

function hideError() {
  errorMessage.classList.add('hidden');
}

// Download Actions
downloadSVG.addEventListener('click', () => {
  if (!currentDiagram) return;
  const blob = new Blob([currentDiagram.svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentDiagram.title.replace(/\s+/g, '_').toLowerCase()}.svg`;
  a.click();
  URL.revokeObjectURL(url);
});

downloadPNG.addEventListener('click', () => {
  if (!currentDiagram) return;
  const svg = svgContainer.querySelector('svg');
  if (!svg) return;

  const svgData = new XMLSerializer().serializeToString(svg);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();
  
  const scale = 2;
  const bbox = svg.getBBox();
  canvas.width = (bbox.width || 800) * scale;
  canvas.height = (bbox.height || 600) * scale;

  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  img.onload = () => {
    if (ctx) {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${currentDiagram!.title.replace(/\s+/g, '_').toLowerCase()}.png`;
      a.click();
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
});

copyJSON.addEventListener('click', () => {
  if (!currentDiagram) return;
  navigator.clipboard.writeText(JSON.stringify(currentDiagram, null, 2));
  const originalText = copyBtnText.textContent;
  copyBtnText.textContent = 'Copied!';
  setTimeout(() => {
    copyBtnText.textContent = originalText;
  }, 2000);
});
