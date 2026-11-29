'use strict';
const itemNames = {log:'ท่อนไม้',planks:'แผ่นไม้',stick:'แท่งไม้',stone:'หินหยาบ',coal:'ถ่านหินหรือถ่านไม้',wool:'ขนแกะสีเดียวกัน',iron:'แท่งเหล็ก',wheat:'ข้าวสาลี'};
const recipes = [
  {id:'planks', title:'แผ่นไม้', output:'planks', qty:'ได้ 4 ชิ้น', ingredients:'ท่อนไม้ 1 บล็อก', note:'เปิดช่องเก็บของก็ทำได้ ท่อนไม้ชนิดใดก็ใช้ได้', slots:['log','','','','','','','','']},
  {id:'bench', title:'โต๊ะคราฟต์', output:'bench', qty:'ได้ 1 ตัว', ingredients:'แผ่นไม้ 4 ชิ้น', note:'ทำในช่องเก็บของได้ แล้วนำไปวางเพื่อเปิดตารางคราฟต์ 3 × 3', slots:['planks','planks','','planks','planks','','','','']},
  {id:'stick', title:'แท่งไม้', output:'stick', qty:'ได้ 4 ชิ้น', ingredients:'แผ่นไม้ 2 ชิ้น', note:'ใช้ทำด้ามเครื่องมือและคบไฟ สูตรนี้ทำในช่องเก็บของได้', slots:['planks','','','planks','','','','','']},
  {id:'woodpick', title:'เสียมไม้', output:'pick-wood', qty:'ได้ 1 อัน', ingredients:'แผ่นไม้ 3 ชิ้น + แท่งไม้ 2 ชิ้น', note:'เสียมชิ้นแรก ใช้ขุดหินเพื่อทำเครื่องมือหิน', slots:['planks','planks','planks','','stick','','','stick','']},
  {id:'stonepick', title:'เสียมหิน', output:'pick-stone', qty:'ได้ 1 อัน', ingredients:'หินหยาบ 3 ก้อน + แท่งไม้ 2 ชิ้น', note:'ใช้ขุดแร่เหล็กและทองแดงได้', slots:['stone','stone','stone','','stick','','','stick','']},
  {id:'torch', title:'คบไฟ', output:'torch', qty:'ได้ 4 อัน', ingredients:'ถ่านหินหรือถ่านไม้ 1 ชิ้น + แท่งไม้ 1 ชิ้น', note:'วางถ่านเหนือแท่งไม้ ใช้ส่องพื้นที่และลดจุดมืด', slots:['coal','','','stick','','','','','']},
  {id:'bed', title:'เตียงธรรมดา', output:'bed', qty:'ได้ 1 เตียง', ingredients:'ขนแกะสีเดียวกัน 3 ชิ้น + แผ่นไม้ 3 ชิ้น', note:'วางเตียงใน Overworld แล้วใช้เพื่อตั้งจุดเกิดใหม่', slots:['wool','wool','wool','planks','planks','planks','','','']},
  {id:'furnace', title:'เตาหลอม', output:'furnace', qty:'ได้ 1 ตัว', ingredients:'หินหยาบ 8 ก้อน', note:'เรียงล้อมช่องกลาง ใช้ทำอาหารและหลอมแร่', slots:['stone','stone','stone','stone','','stone','stone','stone','stone']},
  {id:'chest', title:'หีบ', output:'chest', qty:'ได้ 1 ใบ', ingredients:'แผ่นไม้ 8 ชิ้น', note:'เรียงล้อมช่องกลาง ใช้เก็บของที่ยังไม่ต้องพก', slots:['planks','planks','planks','planks','','planks','planks','planks','planks']},
  {id:'sword', title:'ดาบหิน', output:'sword', qty:'ได้ 1 เล่ม', ingredients:'หินหยาบ 2 ก้อน + แท่งไม้ 1 ชิ้น', note:'ใช้สำหรับต่อสู้ ถืออาหารและเผื่อทางหนีไว้ด้วย', slots:['stone','','','stone','','','stick','','']},
  {id:'bread', title:'ขนมปัง', output:'bread', qty:'ได้ 1 ชิ้น', ingredients:'ข้าวสาลี 3 ชิ้น', note:'ปลูกและเก็บข้าวสาลีที่โตเต็มที่เพื่อทำอาหาร', slots:['wheat','wheat','wheat','','','','','','']},
  {id:'bucket', title:'ถัง', output:'bucket', qty:'ได้ 1 ใบ', ingredients:'แท่งเหล็ก 3 ชิ้น', note:'ใช้ตักน้ำหรือลาวา มีประโยชน์มากเวลาออกสำรวจ', slots:['iron','','iron','','iron','','','','']}
];
const recipeScreenshots = {
  "planks": {
    "file": "assets/screenshots/planks.webp",
    "credit": "Minecraft",
    "source": "https://www.minecraft.net/en-us/article/how-craft",
    "width": 1280,
    "height": 720
  },
  "bench": {
    "file": "assets/screenshots/table.webp",
    "credit": "Minecraft tutorial",
    "source": "https://gpawebdevs.com/2025/christian/",
    "width": 639,
    "height": 495
  },
  "stick": {
    "file": "assets/screenshots/sticks.webp",
    "credit": "Minecraft",
    "source": "https://www.minecraft.net/en-us/article/taking-inventory--stick",
    "width": 748,
    "height": 421
  },
  "woodpick": {
    "file": "assets/screenshots/woodpick.webp",
    "credit": "Sportskeeda",
    "source": "https://www.sportskeeda.com/minecraft/how-to-make-pickaxe-minecraft",
    "width": 800,
    "height": 450
  },
  "stonepick": {
    "file": "assets/screenshots/stonepick.webp",
    "credit": "Deltia's Gaming",
    "source": "https://deltiasgaming.com/how-to-craft-and-use-pickaxe-in-minecraft/",
    "width": 800,
    "height": 450
  },
  "torch": {
    "file": "assets/screenshots/torch.webp",
    "credit": "Beebom",
    "source": "https://beebom.com/how-make-minecraft-torch/",
    "width": 962,
    "height": 750
  },
  "bed": {
    "file": "assets/screenshots/bedrecipe.webp",
    "credit": "Minecraft",
    "source": "https://www.minecraft.net/en-us/article/spawning-and-dying",
    "width": 915,
    "height": 481
  },
  "furnace": {
    "file": "assets/screenshots/furnacerecipe.webp",
    "credit": "ScalaCube",
    "source": "https://scalacube.com/blog/minecraft/how-to-make-a-furnace-in-minecraft",
    "width": 1130,
    "height": 613
  },
  "chest": {
    "file": "assets/screenshots/chest.webp",
    "credit": "Alfa Beta Juega",
    "source": "https://alfabetajuega.com/guia/minecraft-guia-trucos-secretos/como-hacer-un-cofre",
    "width": 1200,
    "height": 665
  },
  "sword": {
    "file": "assets/screenshots/swordexample.webp",
    "credit": "TechTudo",
    "source": "https://www.techtudo.com.br/noticias/2015/07/como-ativar-o-sistema-classico-de-crafting-nos-consoles-em-minecraft.ghtml",
    "width": 984,
    "height": 552
  },
  "bread": {
    "file": "assets/screenshots/bread.webp",
    "credit": "Alfa Beta Juega",
    "source": "https://alfabetajuega.com/guia/minecraft-guia-trucos-secretos/como-hacer-pan",
    "width": 1321,
    "height": 631
  },
  "bucket": {
    "file": "assets/screenshots/bucket.webp",
    "credit": "Minecraft",
    "source": "https://www.minecraft.net/en-us/article/taking-inventory-bucket",
    "width": 748,
    "height": 421
  }
};
const menu = document.getElementById('recipe-menu');
const body = document.getElementById('recipe-body');
function icon(name) {
  return '<svg class="pixel-icon" aria-hidden="true"><use href="assets/items.svg#' + name + '"></use></svg>';
}
function renderRecipe(id) {
  const recipe = recipes.find(function (r) { return r.id === id; }) || recipes[0];
  menu.querySelectorAll('button').forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.recipe === recipe.id)); });
  const slots = recipe.slots.map(function (item) {
    return '<div class="craft-slot" aria-label="' + (item ? itemNames[item] : 'ช่องว่าง') + '">' + (item ? icon(item) : '') + '</div>';
  }).join('');
  const shot = recipeScreenshots[recipe.id];
  const photo = '<figure class="recipe-photo"><a href="' + shot.file + '" target="_blank" rel="noopener noreferrer" aria-label="เปิดภาพสูตร ' + recipe.title + ' ขนาดใหญ่">' +
    '<img src="' + shot.file + '" alt="ภาพหน้าจอเกมจริงแสดงสูตร ' + recipe.title + '" width="' + shot.width + '" height="' + shot.height + '" loading="eager" decoding="async"></a>' +
    '<figcaption>ตัวอย่างจากเกมจริง · หน้าตาบน iPad อาจต่างกัน · ภาพ: <a href="' + shot.source + '" target="_blank" rel="noopener noreferrer">' + shot.credit + '</a></figcaption></figure>';
  body.innerHTML = '<div class="recipe-title"><div><h3>' + recipe.title + '</h3><p class="recipe-meta">' + recipe.note + '</p></div><span class="recipe-count">' + recipe.qty + '</span></div>' +
    photo + '<div class="recipe-visual"><div class="craft-grid" role="img" aria-label="ตัวอย่างการจัดสูตร: ' + recipe.ingredients + '">' + slots + '</div>' +
    '<span class="recipe-equals" aria-hidden="true">=</span><div class="output-slot" role="img" aria-label="ผลลัพธ์: ' + recipe.title + '">' + icon(recipe.output) + '</div></div>' +
    '<p class="recipe-ingredients"><strong>วัตถุดิบ:</strong> ' + recipe.ingredients + '</p>';
}
recipes.forEach(function (recipe) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.recipe = recipe.id;
  button.textContent = recipe.title;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', function () { renderRecipe(recipe.id); });
  menu.appendChild(button);
});
renderRecipe('planks');

const checks = Array.from(document.querySelectorAll('[data-check]'));
const count = document.getElementById('check-count');
const storageKey = 'minecraft-ipad-first-night-v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch (_) { saved = {}; }
checks.forEach(function (box) { box.checked = Boolean(saved[box.dataset.check]); });
function refreshChecks() {
  count.textContent = checks.filter(function (box) { return box.checked; }).length + ' / ' + checks.length;
}
checks.forEach(function (box) {
  box.addEventListener('change', function () {
    const values = {};
    checks.forEach(function (item) { values[item.dataset.check] = item.checked; });
    try { localStorage.setItem(storageKey, JSON.stringify(values)); } catch (_) { /* Checkboxes still work in this session. */ }
    refreshChecks();
  });
});
refreshChecks();

const search = document.getElementById('search');
const results = document.getElementById('search-results');
const chapters = Array.from(document.querySelectorAll('.chapter'));
function runSearch() {
  const query = search.value.trim().toLocaleLowerCase('th');
  results.replaceChildren();
  if (!query) { results.hidden = true; return; }
  const matches = chapters.filter(function (chapter) {
    return (chapter.dataset.search + ' ' + chapter.textContent).toLocaleLowerCase('th').includes(query);
  });
  if (!matches.length) {
    const noResult = document.createElement('p');
    noResult.textContent = 'ไม่พบหัวข้อนี้ ลองค้นคำสั้น ๆ เช่น เตียง หรือ อาหาร';
    results.appendChild(noResult);
  } else {
    matches.slice(0, 8).forEach(function (chapter) {
      const link = document.createElement('a');
      link.href = '#' + chapter.id;
      link.textContent = chapter.querySelector('h2').textContent;
      const label = document.createElement('small');
      label.textContent = 'แตะเพื่อเปิดหัวข้อนี้';
      link.appendChild(label);
      link.addEventListener('click', function () { results.hidden = true; search.blur(); });
      results.appendChild(link);
    });
  }
  results.hidden = false;
}
search.addEventListener('input', function (event) { if (!event.isComposing) runSearch(); });
search.addEventListener('compositionend', runSearch);
search.addEventListener('focus', function () { if (search.value.trim()) runSearch(); });
search.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') { results.hidden = true; search.blur(); }
  if (event.key === 'Enter') { const first = results.querySelector('a'); if (first) { event.preventDefault(); first.click(); } }
});
document.addEventListener('click', function (event) { if (!event.target.closest('.search-wrap')) results.hidden = true; });

if ('IntersectionObserver' in window) {
  const navLinks = Array.from(document.querySelectorAll('.sidebar nav a'));
  const observer = new IntersectionObserver(function (entries) {
    const visible = entries.filter(function (entry) { return entry.isIntersecting; }).sort(function (a,b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
    if (!visible.length) return;
    const id = visible[0].target.id;
    navLinks.forEach(function (link) {
      if (link.getAttribute('href') === '#' + id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-100px 0px -70% 0px', threshold: 0 });
  chapters.forEach(function (chapter) { observer.observe(chapter); });
}
