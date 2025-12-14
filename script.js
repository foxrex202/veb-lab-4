class Question {
    constructor(text, points) {
        this.text = text;
        this.points = points;
    }
    render(container) {
        container.innerHTML = `<h3 class="question-title">${this.text}</h3>`;
    }
    validate() { return 0; }
}

class RadioQuestion extends Question {
    constructor(text, options, correctIndex, points) {
        super(text, points);
        this.options = options;
        this.correctIndex = correctIndex;
        this.shuffledIndices = options.map((_, i) => i).sort(() => Math.random() - 0.5);
    }

    render(container) {
        super.render(container);
        const form = document.createElement('div');
        
        this.shuffledIndices.forEach(originalIndex => {
            const label = document.createElement('label');
            label.className = 'option-label';
            label.innerHTML = `<input type="radio" name="q" value="${originalIndex}"> ${this.options[originalIndex]}`;
            form.appendChild(label);
        });
        container.appendChild(form);
    }

    validate() {
        const selected = document.querySelector('input[name="q"]:checked');
        return selected && parseInt(selected.value) === this.correctIndex ? this.points : 0;
    }
}

class CheckboxQuestion extends Question {
    constructor(text, options, correctIndices, points) {
        super(text, points);
        this.options = options;
        this.correctIndices = correctIndices;
    }

    render(container) {
        super.render(container);
        const form = document.createElement('div');
        this.options.forEach((opt, idx) => {
            const label = document.createElement('label');
            label.className = 'option-label';
            label.innerHTML = `<input type="checkbox" name="q" value="${idx}"> ${opt}`;
            form.appendChild(label);
        });
        container.appendChild(form);
    }

    validate() {
        const checked = Array.from(document.querySelectorAll('input[name="q"]:checked'))
                             .map(el => parseInt(el.value));
        
        const isCorrect = checked.length === this.correctIndices.length &&
                          checked.every(val => this.correctIndices.includes(val));
        return isCorrect ? this.points : 0;
    }
}

class InputQuestion extends Question {
    constructor(text, correctAnswer, points) {
        super(text, points);
        this.correctAnswer = correctAnswer;
    }

    render(container) {
        super.render(container);
        container.insertAdjacentHTML('beforeend', 
            `<input type="text" id="text-answer" placeholder="Ваша відповідь..." class="text-input">`);
    }

    validate() {
        const val = document.getElementById('text-answer').value.trim();
        return val.toLowerCase() === this.correctAnswer.toLowerCase() ? this.points : 0;
    }
}

class DragDropQuestion extends Question {
    constructor(text, pairs, points) {
        super(text, points);
        this.pairs = pairs;
    }

    render(container) {
        super.render(container);
        const wrapper = document.createElement('div');
        wrapper.className = 'match-container';

        const draggablesDiv = document.createElement('div');
        draggablesDiv.className = 'draggables';
        
        const dropzonesDiv = document.createElement('div');
        dropzonesDiv.className = 'dropzones';

        const keys = Object.keys(this.pairs);
        const values = Object.values(this.pairs).sort(() => Math.random() - 0.5);

        values.forEach((val, idx) => {
            const dragEl = document.createElement('div');
            dragEl.className = 'draggable';
            dragEl.draggable = true;
            dragEl.textContent = val;
            
            dragEl.addEventListener('dragstart', e => {
                e.dataTransfer.setData('text', val);
            });
            draggablesDiv.appendChild(dragEl);
        });

        keys.forEach(key => {
            const zone = document.createElement('div');
            zone.className = 'dropzone';
            zone.dataset.key = key;
            zone.innerHTML = `<span>${key}</span>`;

            zone.addEventListener('dragover', e => e.preventDefault());
            zone.addEventListener('drop', e => {
                e.preventDefault();
                const data = e.dataTransfer.getData('text');
                zone.textContent = `${key} = ${data}`;
                zone.dataset.answer = data;
                zone.style.borderColor = '#3498db';
            });
            dropzonesDiv.appendChild(zone);
        });

        wrapper.append(dropzonesDiv, draggablesDiv);
        container.appendChild(wrapper);
    }

    validate() {
        let correctCount = 0;
        const zones = document.querySelectorAll('.dropzone');
        zones.forEach(zone => {
            const key = zone.dataset.key;
            const userAnswer = zone.dataset.answer;
            if (userAnswer === this.pairs[key]) correctCount++;
        });
        return correctCount === Object.keys(this.pairs).length ? this.points : 0;
    }
}

const questionBank = {
    easy: [
        new RadioQuestion("Оператор присвоєння?", ["=", "==", ":"], 0, 1),
        new RadioQuestion("typeof 'Hello'?", ["number", "string", "obj"], 1, 1),
        new CheckboxQuestion("Примітиви?", ["Object", "String", "Boolean"], [1, 2], 1),
        new InputQuestion("Змінна без зміни?", "const", 1),
        new RadioQuestion("5 + '5'?", ["10", "55", "NaN"], 1, 1),
    ],
    medium: [
        new DragDropQuestion("Співставте", {
            "===": "Сувора рівність",
            "%": "Залишок",
            "&&": "І",
            "!=": "Нерівність"
        }, 2),
        new RadioQuestion("2 > 1 && 0 < 5?", ["true", "false"], 0, 2),
        new InputQuestion("Інкремент?", "++", 2),
        new RadioQuestion("Falsy значення?", ["1", "' '", "0"], 2, 2),
    ],
    hard: [
        new InputQuestion("null + 1?", "1", 3),
        new RadioQuestion("[] == ![]?", ["true", "false"], 0, 3),
        new CheckboxQuestion("Найвищий пріоритет?", ["=", "()", "++"], [1], 3),
        new DragDropQuestion("Перетворення", {
            "String(1)": "Явне",
            "1+''": "Неявне",
            "+'1'": "Унарний"
        }, 3)
    ]
};

class Quiz {
    constructor(questions) {
        this.questions = questions.sort(() => Math.random() - 0.5).slice(0, 10);
        this.currentIdx = 0;
        this.score = 0;
        this.maxScore = this.questions.reduce((acc, q) => acc + q.points, 0);
        this.timer = null;
        this.seconds = 0;
    }

    start() {
        document.getElementById('login-section').classList.add('hidden');
        document.getElementById('quiz-section').classList.remove('hidden');
        document.getElementById('q-total').textContent = this.questions.length;
        this.startTimer();
        this.renderQuestion();
    }

    startTimer() {
        this.timer = setInterval(() => {
            this.seconds++;
            const m = Math.floor(this.seconds / 60).toString().padStart(2, '0');
            const s = (this.seconds % 60).toString().padStart(2, '0');
            document.getElementById('timer').textContent = `${m}:${s}`;
        }, 1000);
    }

    renderQuestion() {
        document.getElementById('q-current').textContent = this.currentIdx + 1;
        const container = document.getElementById('question-container');
        container.innerHTML = '';
        this.questions[this.currentIdx].render(container);
    }

    next() {
        const points = this.questions[this.currentIdx].validate();
        this.score += points;

        this.currentIdx++;
        if (this.currentIdx < this.questions.length) {
            this.renderQuestion();
        } else {
            this.finish();
        }
    }

    finish() {
        clearInterval(this.timer);
        document.getElementById('quiz-section').classList.add('hidden');
        document.getElementById('result-section').classList.remove('hidden');
        
        document.getElementById('score-value').textContent = `${this.score} / ${this.maxScore}`;
        
        const resultData = {
            date: new Date().toLocaleString(),
            score: this.score,
            student: document.getElementById('student-display').textContent
        };
        localStorage.setItem('lastResult', JSON.stringify(resultData));
    }
}

document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('username').value;
    const group = document.getElementById('group').value;
    const level = document.getElementById('level-select').value;

    if(name && group) {
        document.getElementById('student-display').textContent = `Студент: ${name} | Група: ${group}`;
        
        const questions = questionBank[level];
        if(!questions || questions.length === 0) {
            alert("Питання ще не додані!");
            return;
        }

        const quiz = new Quiz(questions);
        
        const nextBtn = document.getElementById('next-btn');
        const newBtn = nextBtn.cloneNode(true);
        nextBtn.parentNode.replaceChild(newBtn, nextBtn);
        
        newBtn.addEventListener('click', () => quiz.next());
        
        quiz.start();
    }
});

document.getElementById('restart-btn').addEventListener('click', () => {
    location.reload();
});