/**
 * Calculator — KITEL
 * Full-featured calculator with unit converter, history,
 * backspace, scientific functions, and keyboard support.
 */
;(function () {
  'use strict';

  /* ══════════════════════════════════════════════════════════
     TAB SWITCHING
     ══════════════════════════════════════════════════════════ */
  const tabs   = document.querySelectorAll('.tab');
  const panels = document.querySelectorAll('.panel');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach((t) => t.classList.toggle('active', t === tab));
      panels.forEach((p) => {
        p.classList.remove('active');
        if (p.id === `panel-${target}`) {
          // Re-trigger animation
          void p.offsetWidth;
          p.classList.add('active');
        }
      });
    });
  });

  /* ══════════════════════════════════════════════════════════
     CALCULATOR
     ══════════════════════════════════════════════════════════ */
  const displayExpression = document.getElementById('display-expression');
  const displayCurrent    = document.getElementById('display-current');
  const buttonsContainer  = document.querySelector('.buttons-calc');

  let currentInput  = '0';
  let previousInput = '';
  let operator      = null;
  let shouldReset   = false;
  let lastEquals    = false;
  let expressionStr = '';
  const MAX_DIGITS  = 15;

  /* ── History Storage ───────────────────────────────────── */
  const HISTORY_KEY = 'kitel_calc_history';
  let history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');

  function saveHistory() {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }

  function addToHistory(expression, result) {
    history.unshift({
      expression,
      result: String(result),
      time: Date.now(),
    });
    if (history.length > 50) history.pop();
    saveHistory();
    renderHistory();
  }

  /* ── Helpers ───────────────────────────────────────────── */
  function formatNumber(n) {
    if (n === 'Error') return 'Error';
    const num = parseFloat(n);
    if (isNaN(num)) return '0';
    const str = parseFloat(num.toPrecision(12)).toString();
    const [intPart, decPart] = str.split('.');
    const formatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${formatted}.${decPart}` : formatted;
  }

  function updateDisplay() {
    displayExpression.textContent = expressionStr;
    const formatted = formatNumber(currentInput);
    displayCurrent.textContent = formatted;
    displayCurrent.classList.toggle('shrink', formatted.length > 10);
    displayCurrent.classList.toggle('error', currentInput === 'Error');
  }

  function compute(a, op, b) {
    const left  = parseFloat(a);
    const right = parseFloat(b);
    if (isNaN(left) || isNaN(right)) return 'Error';
    switch (op) {
      case '+': return left + right;
      case '−': return left - right;
      case '×': return left * right;
      case '÷': return right === 0 ? 'Error' : left / right;
      case '^': return Math.pow(left, right);
      default:  return right;
    }
  }

  function setActiveOperator(op) {
    document.querySelectorAll('.btn-op').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === op);
    });
  }

  /* ── Actions ───────────────────────────────────────────── */
  function inputDigit(digit) {
    if (currentInput === 'Error') clear();
    if (lastEquals) { clear(); lastEquals = false; }
    if (shouldReset) { currentInput = ''; shouldReset = false; }
    if (currentInput === '0' && digit !== '.') {
      currentInput = digit;
    } else {
      if (currentInput.replace(/[^0-9]/g, '').length >= MAX_DIGITS) return;
      currentInput += digit;
    }
    updateDisplay();
  }

  function inputDecimal() {
    if (currentInput === 'Error') clear();
    if (lastEquals) { clear(); lastEquals = false; }
    if (shouldReset) { currentInput = '0'; shouldReset = false; }
    if (!currentInput.includes('.')) currentInput += '.';
    updateDisplay();
  }

  function handleOperator(nextOp) {
    if (currentInput === 'Error') return;
    lastEquals = false;

    if (operator && !shouldReset) {
      const result = compute(previousInput, operator, currentInput);
      if (result === 'Error') {
        currentInput = 'Error'; expressionStr = '';
        operator = null; previousInput = '';
        updateDisplay(); return;
      }
      currentInput = String(result);
      previousInput = currentInput;
    } else {
      previousInput = currentInput;
    }

    operator = nextOp;
    const opLabel = nextOp === '^' ? '^' : nextOp;
    expressionStr = `${formatNumber(previousInput)} ${opLabel}`;
    shouldReset = true;
    setActiveOperator(nextOp);
    updateDisplay();
  }

  function evaluate() {
    if (!operator || currentInput === 'Error') return;
    const result = compute(previousInput, operator, currentInput);
    const opLabel = operator === '^' ? '^' : operator;
    const expr = `${formatNumber(previousInput)} ${opLabel} ${formatNumber(currentInput)}`;
    expressionStr = `${expr} =`;
    const finalResult = result === 'Error' ? 'Error' : String(result);
    currentInput = finalResult;

    // Save to history
    if (finalResult !== 'Error') {
      addToHistory(expr, formatNumber(finalResult));
    }

    operator = null;
    previousInput = '';
    shouldReset = true;
    lastEquals = true;
    setActiveOperator(null);
    updateDisplay();
  }

  function clear() {
    currentInput = '0'; previousInput = '';
    operator = null; shouldReset = false;
    lastEquals = false; expressionStr = '';
    setActiveOperator(null);
    updateDisplay();
  }

  function backspace() {
    if (currentInput === 'Error') { clear(); return; }
    if (shouldReset || lastEquals) return;
    currentInput = currentInput.length > 1 ? currentInput.slice(0, -1) : '0';
    updateDisplay();
  }

  function toggleSign() {
    if (currentInput === 'Error' || currentInput === '0') return;
    currentInput = currentInput.startsWith('-')
      ? currentInput.slice(1)
      : '-' + currentInput;
    updateDisplay();
  }

  function percent() {
    if (currentInput === 'Error') return;
    currentInput = String(parseFloat(currentInput) / 100);
    updateDisplay();
  }

  function squareRoot() {
    if (currentInput === 'Error') return;
    const val = parseFloat(currentInput);
    if (val < 0) { currentInput = 'Error'; updateDisplay(); return; }
    const result = Math.sqrt(val);
    expressionStr = `√(${formatNumber(currentInput)})`;
    currentInput = String(result);
    addToHistory(expressionStr, formatNumber(currentInput));
    shouldReset = true; lastEquals = true;
    updateDisplay();
  }

  function square() {
    if (currentInput === 'Error') return;
    const val = parseFloat(currentInput);
    const result = val * val;
    expressionStr = `(${formatNumber(currentInput)})²`;
    currentInput = String(result);
    addToHistory(expressionStr, formatNumber(currentInput));
    shouldReset = true; lastEquals = true;
    updateDisplay();
  }

  /* ── Ripple ────────────────────────────────────────────── */
  function createRipple(button, x, y) {
    const ripple = document.createElement('span');
    ripple.classList.add('ripple');
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${x - rect.left - size / 2}px`;
    ripple.style.top  = `${y - rect.top  - size / 2}px`;
    button.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }

  /* ── Button Clicks ─────────────────────────────────────── */
  buttonsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    createRipple(btn, e.clientX, e.clientY);

    const action = btn.dataset.action;
    const value  = btn.dataset.value;

    switch (action) {
      case 'number':    inputDigit(value);       break;
      case 'decimal':   inputDecimal();          break;
      case 'operator':  handleOperator(value);   break;
      case 'equals':    evaluate();              break;
      case 'clear':     clear();                 break;
      case 'backspace': backspace();             break;
      case 'sign':      toggleSign();            break;
      case 'percent':   percent();               break;
      case 'sqrt':      squareRoot();            break;
      case 'square':    square();                break;
    }
  });

  /* ── Keyboard ──────────────────────────────────────────── */
  const keyMap = {
    '0': () => inputDigit('0'),  '1': () => inputDigit('1'),
    '2': () => inputDigit('2'),  '3': () => inputDigit('3'),
    '4': () => inputDigit('4'),  '5': () => inputDigit('5'),
    '6': () => inputDigit('6'),  '7': () => inputDigit('7'),
    '8': () => inputDigit('8'),  '9': () => inputDigit('9'),
    '.':         inputDecimal,
    '+':         () => handleOperator('+'),
    '-':         () => handleOperator('−'),
    '*':         () => handleOperator('×'),
    '/':         () => handleOperator('÷'),
    '^':         () => handleOperator('^'),
    'Enter':     evaluate,
    '=':         evaluate,
    'Backspace': backspace,
    'Delete':    clear,
    'Escape':    clear,
    '%':         percent,
  };

  const keyToBtnId = {
    '0': 'btn-0', '1': 'btn-1', '2': 'btn-2', '3': 'btn-3',
    '4': 'btn-4', '5': 'btn-5', '6': 'btn-6', '7': 'btn-7',
    '8': 'btn-8', '9': 'btn-9', '.': 'btn-decimal',
    '+': 'btn-add', '-': 'btn-subtract',
    '*': 'btn-multiply', '/': 'btn-divide',
    'Enter': 'btn-equals', '=': 'btn-equals',
    'Escape': 'btn-clear', 'Delete': 'btn-clear',
    'Backspace': 'btn-backspace', '%': 'btn-percent',
    '^': 'btn-power',
  };

  document.addEventListener('keydown', (e) => {
    // Don't intercept when typing in input fields (e.g. converter)
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    const handler = keyMap[e.key];
    if (!handler) return;
    e.preventDefault();
    handler();
    const btnId = keyToBtnId[e.key];
    if (btnId) {
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.classList.add('active');
        const rect = btn.getBoundingClientRect();
        createRipple(btn, rect.left + rect.width / 2, rect.top + rect.height / 2);
        setTimeout(() => btn.classList.remove('active'), 120);
      }
    }
  });

  /* ══════════════════════════════════════════════════════════
     UNIT CONVERTER
     ══════════════════════════════════════════════════════════ */
  const units = {
    length: {
      label: 'Length',
      units: [
        { id: 'km',  name: 'Kilometer',  toBase: 1000     },
        { id: 'm',   name: 'Meter',      toBase: 1        },
        { id: 'cm',  name: 'Centimeter', toBase: 0.01     },
        { id: 'mm',  name: 'Millimeter', toBase: 0.001    },
        { id: 'mi',  name: 'Mile',       toBase: 1609.344 },
        { id: 'yd',  name: 'Yard',       toBase: 0.9144   },
        { id: 'ft',  name: 'Foot',       toBase: 0.3048   },
        { id: 'in',  name: 'Inch',       toBase: 0.0254   },
      ],
    },
    weight: {
      label: 'Weight',
      units: [
        { id: 'kg',  name: 'Kilogram',   toBase: 1       },
        { id: 'g',   name: 'Gram',       toBase: 0.001   },
        { id: 'mg',  name: 'Milligram',  toBase: 0.000001},
        { id: 'lb',  name: 'Pound',      toBase: 0.453592},
        { id: 'oz',  name: 'Ounce',      toBase: 0.028349},
        { id: 't',   name: 'Metric Ton', toBase: 1000    },
      ],
    },
    temperature: {
      label: 'Temperature',
      units: [
        { id: '°C', name: 'Celsius'    },
        { id: '°F', name: 'Fahrenheit' },
        { id: 'K',  name: 'Kelvin'     },
      ],
      custom: true,
    },
    volume: {
      label: 'Volume',
      units: [
        { id: 'L',    name: 'Liter',       toBase: 1        },
        { id: 'mL',   name: 'Milliliter',  toBase: 0.001    },
        { id: 'gal',  name: 'Gallon (US)', toBase: 3.78541  },
        { id: 'qt',   name: 'Quart',       toBase: 0.946353 },
        { id: 'pt',   name: 'Pint',        toBase: 0.473176 },
        { id: 'cup',  name: 'Cup',         toBase: 0.236588 },
        { id: 'floz', name: 'Fl Ounce',    toBase: 0.029574 },
      ],
    },
    area: {
      label: 'Area',
      units: [
        { id: 'km²',     name: 'Sq Kilometer', toBase: 1e6      },
        { id: 'm²',      name: 'Sq Meter',     toBase: 1        },
        { id: 'ft²',     name: 'Sq Foot',      toBase: 0.092903 },
        { id: 'in²',     name: 'Sq Inch',      toBase: 0.000645 },
        { id: 'acre',    name: 'Acre',         toBase: 4046.86  },
        { id: 'hectare', name: 'Hectare',      toBase: 10000    },
      ],
    },
  };

  const convFromValue = document.getElementById('conv-from-value');
  const convToValue   = document.getElementById('conv-to-value');
  const convFromUnit  = document.getElementById('conv-from-unit');
  const convToUnit    = document.getElementById('conv-to-unit');
  const convSwap      = document.getElementById('conv-swap');
  const catBtns       = document.querySelectorAll('.cat-btn');

  let activeCategory = 'length';

  function populateUnits(category) {
    const data = units[category];
    convFromUnit.innerHTML = '';
    convToUnit.innerHTML   = '';
    data.units.forEach((u, i) => {
      const opt1 = new Option(`${u.id} — ${u.name}`, u.id);
      const opt2 = new Option(`${u.id} — ${u.name}`, u.id);
      convFromUnit.add(opt1);
      convToUnit.add(opt2);
    });
    // Default: pick first and second
    convFromUnit.selectedIndex = 0;
    convToUnit.selectedIndex = Math.min(1, data.units.length - 1);
  }

  function convertTemperature(val, from, to) {
    // Convert to Celsius first
    let celsius;
    if (from === '°C') celsius = val;
    else if (from === '°F') celsius = (val - 32) * 5 / 9;
    else celsius = val - 273.15; // K

    if (to === '°C') return celsius;
    if (to === '°F') return celsius * 9 / 5 + 32;
    return celsius + 273.15; // K
  }

  function convert() {
    const val = parseFloat(convFromValue.value);
    if (isNaN(val) || convFromValue.value === '') {
      convToValue.value = '';
      return;
    }
    const data = units[activeCategory];
    const from = convFromUnit.value;
    const to   = convToUnit.value;

    let result;
    if (data.custom) {
      result = convertTemperature(val, from, to);
    } else {
      const fromUnit = data.units.find((u) => u.id === from);
      const toUnit   = data.units.find((u) => u.id === to);
      const baseVal  = val * fromUnit.toBase;
      result = baseVal / toUnit.toBase;
    }

    convToValue.value = parseFloat(result.toPrecision(10)).toString();
  }

  // Category buttons
  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      catBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category;
      populateUnits(activeCategory);
      convFromValue.value = '';
      convToValue.value = '';
    });
  });

  // Live conversion
  convFromValue.addEventListener('input', convert);
  convFromUnit.addEventListener('change', convert);
  convToUnit.addEventListener('change', convert);

  // Swap
  convSwap.addEventListener('click', () => {
    const tmpUnit = convFromUnit.value;
    convFromUnit.value = convToUnit.value;
    convToUnit.value = tmpUnit;
    convert();
  });

  // Init converter
  populateUnits('length');

  /* ══════════════════════════════════════════════════════════
     HISTORY
     ══════════════════════════════════════════════════════════ */
  const historyList  = document.getElementById('history-list');
  const historyEmpty = document.getElementById('history-empty');
  const historyClear = document.getElementById('history-clear');

  function timeAgo(ts) {
    const diff = Date.now() - ts;
    const secs = Math.floor(diff / 1000);
    if (secs < 60) return 'Just now';
    const mins = Math.floor(secs / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  function renderHistory() {
    historyList.innerHTML = '';
    historyEmpty.classList.toggle('hidden', history.length > 0);

    history.forEach((item, i) => {
      const li = document.createElement('li');
      li.className = 'history-item';
      li.style.animationDelay = `${i * 0.04}s`;
      li.innerHTML = `
        <div class="history-expr">${item.expression}</div>
        <div class="history-result">= ${item.result}</div>
        <div class="history-time">${timeAgo(item.time)}</div>
      `;
      // Click to load result
      li.addEventListener('click', () => {
        // Switch to calculator tab
        document.getElementById('tab-calc').click();
        currentInput = item.result.replace(/,/g, '');
        shouldReset = true;
        lastEquals = true;
        expressionStr = item.expression;
        updateDisplay();
      });
      historyList.appendChild(li);
    });
  }

  historyClear.addEventListener('click', () => {
    history = [];
    saveHistory();
    renderHistory();
  });

  // Init
  renderHistory();
  updateDisplay();
})();
