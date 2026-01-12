// Create floating popup
function createPopup() {
  // Check if popup already exists
  if (document.getElementById('smart-search-popup')) {
    return;
  }

  const popup = document.createElement('div');
  popup.id = 'smart-search-popup';
  popup.innerHTML = `
    <div class="popup-header" id="popup-header">
      <div class="popup-controls">
        <button class="minimize-btn" id="minimize-btn">−</button>
        <button class="close-btn" id="close-btn">×</button>
      </div>
      <div class="popup-header-content">
        <img src="${chrome.runtime.getURL('logo.png')}" class="popup-logo" alt="Logo">
        <h2>חיפוש חכם</h2>
      </div>
    </div>
    <div class="nav">
      <button class="tab-btn active" data-tab="search">חיפוש</button>
      <button class="tab-btn" data-tab="settings">הגדרות</button>
    </div>
    <div class="popup-content">
      <!-- Search Tab -->
      <div class="tab-content active" id="search-tab">
        <div class="search-container">
          <div class="search-box">
            <input type="text" class="search-input" id="search-input" placeholder="הזן טקסט לחיפוש...">
            <button class="search-btn" id="search-btn">חפש</button>
          </div>
        </div>
        <div class="results" id="results">
          <div class="empty-state">הזן ערך ולחץ על חיפוש</div>
        </div>
        <div class="stop-box" id="stop-box">
            <button class="stop-btn" id="stop-btn">עצור</button>
        </div>
      </div>

      <!-- Settings Tab -->
      <div class="tab-content" id="settings-tab">
        <div class="settings-group">
          <label class="settings-label">🔑 API Key</label>
          <input type="text" class="settings-input masked" id="api-key-input" placeholder="הזן את ה-API Key שלך"">

			<div class="check-div">
				<input type="checkbox" class="inp-check" id="configuration-files" name="configuration-files" checked>
				<label class="lbl-check" for="configuration-files">אל תחפש בקבצי הגדרות</label>
			</div>
			<div class="check-div">
				<input type="checkbox" class="inp-check" id="file-names" name="file-names">
				<label class="lbl-check" for="file-names">אל תחפש בשמות קבצים</label>
			</div>
			<div class="check-div">
				<input type="checkbox" class="inp-check" id="file-descriptions" name="file-descriptions">
				<label class="lbl-check" for="file-descriptions">אל תחפש בתיאורי קבצים</label>
			</div>
			<div class="check-div">
				<input type="checkbox" class="inp-check" id="log-files" name="log-files">
				<label class="lbl-check" for="log-files">אל תחפש בקבצי לוג</label>
			</div>
			<div class="check-div">
				<input type="checkbox" class="inp-check ck-specific-path" id="specific-path-only" name="specific-path-only">
				<label class="lbl-check" for="specific-path-only">חפש בנתיב מסויים בלבד</label>
				<input type="text" class="specific-path" id="specific-path" placeholder="נתיב ספציפי" value="/">
			</div>
        </div>
        <button class="save-btn" id="save-settings-btn">שמור הגדרות</button>
        <div id="success-message" style="display: none;"></div>
        <div class="info-box">
          💡 ה-API Key נשמר באופן מאובטח במכשיר שלך בלבד
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(popup);
  initializePopup();
}

// Initialize popup functionality
function initializePopup() {
  const popup = document.getElementById('smart-search-popup');
  const header = document.getElementById('popup-header');
  const minimizeBtn = document.getElementById('minimize-btn');
  const closeBtn = document.getElementById('close-btn');
  
  popup.classList.toggle('minimized');
  const input = document.getElementById('api-key-input');

  input.addEventListener('focus', () => {
    input.type = 'password';  // הפוך ל-password רק כשמשתמש מתחיל להקליד
  });

	
  // Make popup draggable
  let isDragging = false;
  let currentX;
  let currentY;
  let initialX;
  let initialY;

  header.addEventListener('mousedown', dragStart);
  document.addEventListener('mousemove', drag);
  document.addEventListener('mouseup', dragEnd);

  function dragStart(e) {
    if (e.target.closest('.popup-controls')) return;
    
    initialX = e.clientX - popup.offsetLeft;
    initialY = e.clientY - popup.offsetTop;
    isDragging = true;
  }

  function drag(e) {
    if (isDragging) {
      e.preventDefault();
      currentX = e.clientX - initialX;
      currentY = e.clientY - initialY;
      popup.style.left = currentX + 'px';
      popup.style.top = currentY + 'px';
    }
  }

  function dragEnd() {
    isDragging = false;
  }

  // Minimize functionality
  minimizeBtn.addEventListener('click', () => {
    popup.classList.toggle('minimized');
  });

  // Close functionality
  closeBtn.addEventListener('click', () => {
    popup.remove();
  });

  // Click minimized popup to restore
  popup.addEventListener('click', (e) => {
    if (popup.classList.contains('minimized') && e.target === popup) {
      popup.classList.remove('minimized');
    }
  });

  // Tab navigation
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(tab + '-tab').classList.add('active');
    });
  });

  // Load saved API key
  chrome.storage.local.get(['apiKey'], (result) => {
    if (result.apiKey) {
		console.log(result.apiKey, result);
      document.getElementById('api-key-input').value = result.apiKey;
    }
  });
  chrome.storage.local.get(['apiKey', 'searchSettings'], (result) => {
	console.log(result);
    if (result.apiKey) {
		document.getElementById('api-key-input').value = result.apiKey;
    }
    if (result.searchSettings) {
		const searchSettingsObj = JSON.parse(result.searchSettings);
		document.getElementById("configuration-files").checked = searchSettingsObj.excludesConfigurationFiles;
		document.getElementById("file-names").checked = searchSettingsObj.excludesFileNames;
		document.getElementById("file-descriptions").checked = searchSettingsObj.excludesFileDescriptions;
		document.getElementById("log-files").checked = searchSettingsObj.excludesLogFiles;
		document.getElementById('specific-path').value = searchSettingsObj.specificPath;
		document.getElementById("specific-path-only").checked = searchSettingsObj.specificPath;
    }
	
  });

  // Save settings
  document.getElementById('save-settings-btn').addEventListener('click', () => {
	saveSettings();
  });

  // Search functionality
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');
  const stopBtn = document.getElementById('stop-btn');

  stopBtn.addEventListener('click', () => {
      stopSearch();
  });
  
  searchBtn.addEventListener('click', () => {
    const query = searchInput.value.trim();
    if (query) {
      performSearch(query);
    }
  });

  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const query = searchInput.value.trim();
      if (query) {
        performSearch(query);
      }
    }
  });
}

function saveSettings(){
    const apiKey = document.getElementById('api-key-input').value.trim();
	const specificPathOnly = document.getElementById("specific-path-only").checked;
	const searchSettingsObj = {
	  excludesConfigurationFiles: document.getElementById("configuration-files").checked,
	  excludesFileNames: document.getElementById("file-names").checked,
	  excludesFileDescriptions: document.getElementById("file-descriptions").checked,
	  excludesLogFiles: document.getElementById("log-files").checked,
	  specificPath: specificPathOnly ? document.getElementById('specific-path').value.trim() : '/'
	};

	const searchSettings = JSON.stringify(searchSettingsObj);
	console.log(searchSettings);
	
    chrome.storage.local.set({ apiKey,  searchSettings}, () => {
      const msg = document.getElementById('success-message');
      msg.textContent = '✓ ההגדרות נשמרו בהצלחה!';
      msg.className = 'success-message';
      msg.style.display = 'block';
      
      setTimeout(() => {
        msg.style.display = 'none';
      }, 3000);
    });	
}

function showStopBtn(){
  const stopBox = document.getElementById('stop-box');
  stopBox.classList.add("display");
}

function hideStopBtn(){
  const stopBox = document.getElementById('stop-box');
  stopBox.classList.remove("display");
}

// Perform search
async function performSearch(query) {
  saveSettings();
  const resultsDiv = document.getElementById('results');
  resultsDiv.innerHTML = '<div class="loading"><div class="spinner"></div><p>מחפש...</p></div>';
  showStopBtn();
  try {
    // Get API key from storage
    const settings = await chrome.storage.local.get(['apiKey', 'searchSettings']);

    if (!settings.apiKey) {
      resultsDiv.innerHTML = '<div class="error-state">⚠️ נא להגדיר API Key בהגדרות</div>';
      return;
    }

    // TODO: Replace with your actual API endpoint
    const API_URL = 'https://yemotsearch.htp.co.il/api/search/start';
    /*const API_URL = 'https://localhost:7173/api/search/start';*/
	
	const myHeaders = new Headers();
	myHeaders.append("Yemot-Token", settings.apiKey);
	myHeaders.append("searchSettings", settings.searchSettings);
	myHeaders.append("Content-Type", "application/json");

	const raw = JSON.stringify({
	  "searchText": query
	});

	const requestOptions = {
	  method: "POST",
	  headers: myHeaders,
	  body: raw,
	  redirect: "follow"
	};
	
	
	fetch(API_URL, requestOptions)
		.then((response) => response.json())
		.then((result) => displayResults(result, resultsDiv))
		.catch((error) => displayServerError(error, resultsDiv));

  } catch (error) {
    console.error('Search error:', error);
    resultsDiv.innerHTML = `<div class="error-state">❌ שגיאה בחיפוש<br><small>${escapeHtml(error.message)}</small></div>`;
	hideStopBtn();
  }
}

// Stop search
async function stopSearch() {
  try {
    // Get API key from storage
    const settings = await chrome.storage.local.get(['apiKey']);

    // TODO: Replace with your actual API endpoint
    const API_URL = 'https://yemotsearch.htp.co.il/api/search/stop';
    /*const API_URL = 'https://localhost:7173/api/search/stop';*/
	
	const myHeaders = new Headers();
	myHeaders.append("Yemot-Token", settings.apiKey);
	myHeaders.append("Content-Type", "application/json");

	const requestOptions = {
	  method: "POST",
	  headers: myHeaders,
	  redirect: "follow"
	};
	
	
	fetch(API_URL, requestOptions);

  } catch (error) {
    console.error('Search error:', error);
    resultsDiv.innerHTML = `<div class="error-state">❌ שגיאה בעצירה<br><small>${escapeHtml(error.message)}</small></div>`;
  }
	hideStopBtn();
}

function displayResults(results, resultsDiv) {
	if (results && results.length > 0) {
		resultsDiv.innerHTML = results.map(item => `
			<div class="result-item">
			<div class="result-title">${escapeHtml(item.fileName || 'תוצאה')}</div>
			<div class="result-description">${escapeHtml(item.path)}</div>
			<div class="result-description">${escapeHtml(item.snippet)}</div>
			</div>
		`).join('');
		
		// הוספת click event לכל result-item
		const items = resultsDiv.querySelectorAll('.result-item');
		items.forEach((el, index) => {
			el.addEventListener('click', () => {
				let fullPath = results[index].path;

				// הסרת שם הקובץ מה-path
				let lastSlash = fullPath.lastIndexOf('/');
				let pathWithoutFile = lastSlash !== -1 ? fullPath.substring(0, lastSlash) : fullPath;

				// URL חדש עם הנתיב ישירות
				const newUrl = `${window.location.origin}${window.location.pathname}#/IVR?filter={"path":"${pathWithoutFile}"}`;

				// נעדכן את ה-URL ונטען אותו מחדש
				window.location.href = newUrl;
			});
		});
	} else {
		resultsDiv.innerHTML = '<div class="empty-state">לא נמצאו תוצאות</div>';
	}
	hideStopBtn();
}

function displayServerError(error, resultsDiv){
	console.error('server error:', error);
	resultsDiv.innerHTML = `<div class="error-state">❌ שגיאה בשרת<br><small>${escapeHtml(error.message)}</small></div>`;
	hideStopBtn();
}

function itemClick(path){
	
}

// Utility function to escape HTML
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// Initialize when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', createPopup);
} else {
  createPopup();
}