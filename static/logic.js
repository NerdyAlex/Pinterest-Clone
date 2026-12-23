const wrapper = document.getElementById("wrapper");
const form = document.getElementById("form");

function getCookie(name) {
    const cookie = document.cookie
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith(name + "="));
    return cookie ? decodeURIComponent(cookie.substring(name.length + 1)) : null;
}
const csrftoken = getCookie("csrftoken");

async function getUsername() {
    const response = await fetch("/api/getUser/");
    if (!response.ok) throw new Error(`Could not get user (${response.status})`);
    const data = await response.json();
    return data.username;
}


async function editTitle(pin) {
    const title = prompt("New title:", pin.title);
    if (!title || !title.trim()) return;

    const response = await fetch(`/api/updatetitle/${pin.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRFToken": csrftoken },
        body: JSON.stringify({ title: title.trim() }),
    });

    if (response.ok) await list();
    else alert("Could not update the title.");
}


// Builds one pin card. User data is set with textContent/properties,
// so it is never treated as HTML.
function createCard(pin, currentUser) {
    const card = document.createElement("div");
    card.className = "relative break-inside-avoid mb-5 w-[190px] lg:w-[250px]";
    card.innerHTML = `
        <img class="pin-img rounded-2xl w-full h-auto" alt="">
        <p class="pin-title"></p>
        <div class="flex justify-between items-center">
            <small class="pin-author font-bold"></small>
            <button type="button" class="menu-btn hover:cursor-pointer hover:bg-pink-700 flex items-center justify-center w-6 h-6 rounded-full bg-pink-400">
                <img class="w-[90%]" src="/static/menu.png" alt="Menu">
            </button>
        </div>
        <div class="menu z-10 hidden absolute right-0 bottom-8 w-[100px] rounded border bg-white">
            <ul class="font-semibold font-mono">
                <li class="owner-only"><button type="button" class="edit-btn w-full text-left rounded-t px-2 py-1 hover:cursor-pointer hover:bg-pink-400 hover:text-white">Edit</button></li>
                <li class="owner-only"><button type="button" class="delete-btn w-full text-left px-2 py-1 hover:cursor-pointer hover:bg-pink-400 hover:text-white">Delete</button></li>
                <li><button type="button" class="view-btn w-full text-left px-2 py-1 hover:cursor-pointer hover:bg-pink-400 hover:text-white">View</button></li>
                <li><a class="download-link block rounded-b px-2 py-1 hover:bg-pink-400 hover:text-white" download>Download</a></li>
            </ul>
        </div>
    `;

    card.querySelector(".pin-img").src = pin.img_url;
    card.querySelector(".pin-title").textContent = pin.title;
    card.querySelector(".pin-author").textContent = pin.author;
    card.querySelector(".view-btn").addEventListener("click", () => showPin(pin));
    card.querySelector(".download-link").href = pin.img_url;
    card.querySelector(".delete-btn").dataset.id = pin.id;
    card.querySelector(".edit-btn").addEventListener("click", () => editTitle(pin));

    // Only the pin's author gets Edit and Delete.
    if (pin.author !== currentUser) {
        card.querySelectorAll(".owner-only").forEach((item) => item.remove());
    }
    return card;
}


// Shows one pin in a popup over the blurred home page.
function showPin(pin) {
    const overlay = document.createElement("div");
    overlay.className = "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm";
    overlay.innerHTML = `
        <div class="flex flex-col w-[90vw] max-w-[480px] h-[80vh] overflow-hidden bg-white rounded-3xl shadow-xl">
            <div class="flex-1 min-h-0 bg-gray-100">
                <img class="pin-img w-full h-full object-contain" alt="">
            </div>
            <div class="shrink-0 p-5 flex flex-col gap-4">
                <div class="flex items-center justify-between">
                    <button type="button" class="like-btn text-2xl hover:cursor-pointer" aria-label="Like"></button>
                    <a class="pin-download rounded-full bg-pink-400 hover:bg-pink-700 text-white text-sm font-bold px-4 py-2" download>Download</a>
                </div>
                <p class="pin-title break-words text-xl font-semibold text-gray-800"></p>
                <div class="flex items-center gap-2">
                    <span class="pin-initial flex shrink-0 items-center justify-center w-8 h-8 rounded-full bg-pink-200 font-bold uppercase"></span>
                    <small class="pin-author text-sm font-bold break-all"></small>
                </div>
            </div>
        </div>
    `;

    overlay.querySelector(".pin-img").src = pin.img_url;
    overlay.querySelector(".pin-download").href = pin.img_url;
    overlay.querySelector(".pin-title").textContent = pin.title;
    overlay.querySelector(".pin-author").textContent = pin.author;
    overlay.querySelector(".pin-initial").textContent = String(pin.author).charAt(0);

    const likeBtn = overlay.querySelector(".like-btn");
    
    function drawLike() {
        const heart = pin.liked ? "♥" : "♡";
        const count = document.createElement("span");
        count.className = "text-xl inline-block ml-2 px-1";
        count.textContent = pin.like_count;

        likeBtn.replaceChildren(heart, count);
        likeBtn.classList.toggle("text-red-500", pin.liked);
        likeBtn.setAttribute("aria-pressed", pin.liked);
    }


    likeBtn.addEventListener("click", async () => {
        const response = await fetch(`/api/like/${pin.id}/`, {
            method: "POST",
            headers: { "X-CSRFToken": csrftoken },
        });
        if (!response.ok) return alert("Could not like the pin.");
        Object.assign(pin, await response.json());
        drawLike();
    });
    drawLike();

    function close() {
        overlay.remove();
        document.removeEventListener("keydown", onKey);
    }
    function onKey(e) {
        if (e.key === "Escape") close();
    }

    // Close when the blurred background (not the card) is clicked.
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) close();
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
}


let limit = 20;
let hasMore = true;
let loading = false;
async function list() {
    

    if (!wrapper) return;

    try {
        const response = await fetch(`/api/list/?limit=${limit}`);
        if (!response.ok) throw new Error(`Could not load pins (${response.status})`);
        const pins = await response.json();
        hasMore = pins.length === limit;
        // If the user can't be fetched, show no owner options.
        const currentUser = await getUsername().catch(() => null);
        wrapper.replaceChildren(...pins.map((pin) => createCard(pin, currentUser)));
    } catch (error) {
        console.error(error);
        wrapper.textContent = "Could not load pins. Please refresh.";
    }
}

async function deletePin(id) {
    if (!confirm("Delete this pin?")) return;

    try {
        const response = await fetch(`/api/delete/${id}/`, {
            method: "DELETE",
            headers: { "X-CSRFToken": csrftoken },
        });
        if (!response.ok) throw new Error(`Delete failed (${response.status})`);
        await list();
    } catch (error) {
        console.error(error);
        alert("Could not delete the pin.");
    }
}

// One click listener handles every menu and delete button.
if (wrapper) {
    document.addEventListener("click", (e) => {
        const menuBtn = e.target.closest(".menu-btn");
        const clickedMenu = menuBtn
            ? menuBtn.parentElement.nextElementSibling
            : e.target.closest(".menu");

        document.querySelectorAll(".menu").forEach((menu) => {
            if (menu !== clickedMenu) menu.classList.add("hidden");
        });

        if (menuBtn) clickedMenu.classList.toggle("hidden");

        const deleteBtn = e.target.closest(".delete-btn");
        if (deleteBtn) deletePin(deleteBtn.dataset.id);
    });

    list();
}

if (form) {
    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const file = document.getElementById("file").files[0];
        const title = document.getElementById("title").value.trim();
        if (!file || !title) {
            alert("Add an image and a title.");
            return;
        }

        try {
            const formData = new FormData();
            formData.append("image", file);
            formData.append("title", title);
            formData.append("author", await getUsername());

            const response = await fetch("/api/create/", {
                method: "POST",
                headers: { "X-CSRFToken": csrftoken },
                body: formData,
            });
            if (!response.ok) throw new Error(`Post failed (${response.status})`);

            form.reset();
            alert("Posted");
            await list();
        } catch (error) {
            console.error(error);
            alert("Could not post the pin.");
        }
    });
}


window.addEventListener("scroll", async () => {
    const nearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 300;
    if (!wrapper || !nearBottom || loading || !hasMore) return;

    loading = true;
    limit += 20;
    await list();
    loading = false;
});





// function displaymenu(){
//     if (btn && menu) {
//         btn.addEventListener("click", (e) => {
//             e.stopPropagation();
//             menu.classList.toggle("hidden");
//         });

//         document.addEventListener("click", (e) => {
//             if (!menu.contains(e.target) && !btn.contains(e.target)) {
//                 menu.classList.add("hidden");
//             }
//         });

//     }
// }












// async function pinView(item) {
//     let id = item.id
//     console.log(`Hello id no ${id}`)


//     let url = `http://127.0.0.1:8000/api/view/${id}/`
//     let response = await fetch(url)
//     let data = await response.json()
//     console.log(data)


//     let pin = `
//     <div class="z-2 p-5 border w-[500px]  h-[500px] bg-pink-200 rounded-2xl flex  items-center gap-4 justify-between">

//     <img class="rounded-2xl w-[250px] h-full" src=${data.img_url}>
//     <div class="flex w-[200px] h-full  items-end">
//         <div class="flex flex-col bg-slate-200 p-2 rounded-b-2xl items-end pb-5">

//             <p class="text-[19px] font-semibold text-gray-700 text-end">${data.title}</p>
//             <small class="mt-3 text-sm font-bold text-end">${data.author}</small>

//         </div>
//     </div>
// </div>
//     `
//     PinView.innerHTML += pin


// }