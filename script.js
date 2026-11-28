const startBtn = document.getElementById('startBtn');
const volumeBar = document.getElementById('volumeBar');
const sensitivityInput = document.getElementById('sensitivity');
const spawnRateInput = document.getElementById('spawnRate');
const rateValue = document.getElementById('rateValue');
const themeSelect = document.getElementById('themeSelect');
const safariStage = document.getElementById('safari-stage');

const animalPools = {
    savanna: ["🦁", "🐘", "🦒", "🐒", "🦓", "🦛", "🐆", "🦩"],
    jungle: ["🐯", "🐍", "🐊", "🦜", "🦧", "🐆", "🐸", "🦥"], 
    ocean: ["🐠", "🐟", "🐡", "🐙", "🦑", "🦐", "🐬", "🦀"],
    space: ["👽", "🚀", "🛸", "🤖", "👨‍🚀", "👾", "🌟"]
};

let currentTheme = "savanna";
let volumeLimit = parseInt(sensitivityInput.value, 10);
let spawnIntervalSeconds = parseInt(spawnRateInput.value, 10);
let activeAnimals = []; 
let spawnIntervalId = null;
let gameLoopId = null;

// Weltenwechsel
themeSelect.addEventListener('change', (e) => {
    currentTheme = e.target.value;
    safariStage.className = `theme-${currentTheme}`;
    removeAllAnimalsImmediately(); 
});

// Empfindlichkeit
sensitivityInput.addEventListener('input', (e) => {
    volumeLimit = parseInt(e.target.value, 10);
});

// Funktion, um den Text im Menü schön zu formatieren (Sekunden vs. Minuten)
function updateRateLabel(seconds) {
    if (seconds < 60) {
        rateValue.innerText = seconds + " Sek";
    } else {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        if (remainingSeconds === 0) {
            rateValue.innerText = minutes + " Min";
        } else {
            rateValue.innerText = `${minutes}m ${remainingSeconds}s`;
        }
    }
}

// Live-Anpassung des Timers
spawnRateInput.addEventListener('input', (e) => {
    spawnIntervalSeconds = parseInt(e.target.value, 10);
    updateRateLabel(spawnIntervalSeconds);
    
    if (startBtn.disabled) {
        restartSpawnTimer();
    }
});

function spawnAnimal() {
    const pool = animalPools[currentTheme];
    const randomEmoji = pool[Math.floor(Math.random() * pool.length)];

    const animalDiv = document.createElement('div');
    animalDiv.className = 'animal-spirit hidden'; 
    animalDiv.innerText = randomEmoji;

    const startX = Math.floor(Math.random() * 70) + 15;
    animalDiv.style.left = startX + "%";

    let bottomValue = 0;
    if (currentTheme === "ocean") {
        bottomValue = Math.floor(Math.random() * 50) + 20 + "%";
    } else if (currentTheme === "space") {
        bottomValue = Math.floor(Math.random() * 65) + 15 + "%";
    } else if (currentTheme === "jungle") {
        bottomValue = Math.floor(Math.random() * 25) + 25 + "px";
    } else {
        bottomValue = Math.floor(Math.random() * 40) + 50 + "px";
    }
    animalDiv.style.bottom = bottomValue;

    safariStage.appendChild(animalDiv);

    // DEUTLICH LANGSAMER: Werte von 0.01 bis 0.04 (vorher war es bis zu 0.20)
    const speed = (Math.random() * 0.03) + 0.01; 
    const direction = Math.random() > 0.5 ? 1 : -1; 

    const animalObj = {
        element: animalDiv,
        x: startX,
        speed: speed,
        direction: direction
    };

    activeAnimals.push(animalObj);

    setTimeout(() => {
        animalDiv.classList.remove('hidden');
        updateAnimalStyle(animalObj);
    }, 50);
}

function updateAnimalStyle(animalObj) {
    animalObj.element.style.left = animalObj.x + "%";
    if (animalObj.direction === -1) {
        animalObj.element.style.transform = "scaleX(-1)";
    } else {
        animalObj.element.style.transform = "scaleX(1)";
    }
}

function updateMovement() {
    activeAnimals.forEach(animalObj => {
        if (!animalObj.element.classList.contains('hidden')) {
            animalObj.x += animalObj.speed * animalObj.direction;

            if (animalObj.x > 88) {
                animalObj.x = 88;
                animalObj.direction = -1;
            } else if (animalObj.x < 5) {
                animalObj.x = 5;
                animalObj.direction = 1;
            }

            updateAnimalStyle(animalObj);
        }
    });

    gameLoopId = requestAnimationFrame(updateMovement);
}

function scareAllAnimals() {
    activeAnimals.forEach(animalObj => {
        animalObj.element.classList.add('hidden');
        setTimeout(() => {
            animalObj.element.remove();
        }, 800);
    });
    activeAnimals = []; 
}

function removeAllAnimalsImmediately() {
    activeAnimals.forEach(animalObj => animalObj.element.remove());
    activeAnimals = [];
}

// Timer nutzt nun direkt die eingestellten Sekunden mal 1000
function restartSpawnTimer() {
    if (spawnIntervalId) {
        clearInterval(spawnIntervalId);
    }
    const intervalMs = spawnIntervalSeconds * 1000;

    spawnIntervalId = setInterval(() => {
        if (!volumeBar.classList.contains('too-loud')) {
            if (activeAnimals.length < 20) { 
                spawnAnimal();
            }
        }
    }, intervalMs);
}

startBtn.addEventListener('click', async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        startBtn.disabled = true;
        startBtn.innerText = "Safari läuft...";

        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        analyser.fftSize = 256;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        function checkVolume() {
            analyser.getByteFrequencyData(dataArray);
            
            let total = 0;
            for (let i = 0; i < bufferLength; i++) {
                total += dataArray[i];
            }
            let averageVolume = total / bufferLength;

            let barWidth = Math.min(averageVolume * 2, 100);
            volumeBar.style.width = barWidth + "%";

            if (averageVolume > volumeLimit) {
                volumeBar.classList.add('too-loud');
                scareAllAnimals(); 
            } else {
                volumeBar.classList.remove('too-loud');
            }

            requestAnimationFrame(checkVolume);
        }

        restartSpawnTimer();
        updateMovement(); 
        checkVolume();

    } catch (err) {
        alert("Mikrofon-Zugriff verweigert.");
        console.error(err);
    }
});

// Beim ersten Laden direkt den Label-Text richtig setzen
updateRateLabel(spawnIntervalSeconds);