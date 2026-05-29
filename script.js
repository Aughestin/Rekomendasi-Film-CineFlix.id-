const API_KEY = '2904d48fd7a9c08a97a669cf9d53043d';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_URL = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_URL = 'https://image.tmdb.org/t/p/original';

const movieGrid = document.getElementById('movie-grid');
const heroSlider = document.getElementById('hero-slider');
const genreList = document.getElementById('genre-list');
const searchInput = document.getElementById('search-input');

let currentMovies = []; 

async function fetchData(endpoint) {
    try {
        const res = await fetch(`${BASE_URL}${endpoint}${endpoint.includes('?') ? '&' : '?'}api_key=${API_KEY}`);
        const data = await res.json();
        return data;
    } catch (err) {
        console.error("Fetch Error:", err);
    }
}

function displayMovies(movies, isWatchlistPage = false) {
    if (!movieGrid) return;
    movieGrid.innerHTML = '';
    currentMovies = movies;

    const emptyMsg = document.getElementById('empty-msg');
    const watchlistCount = document.getElementById('watchlist-count');

    if (isWatchlistPage && watchlistCount) {
        watchlistCount.innerText = `You have ${movies.length} movies saved`;
    }

    if (movies.length === 0) {
        if (isWatchlistPage && emptyMsg) emptyMsg.style.display = 'block';
        return;
    } else {
        if (emptyMsg) emptyMsg.style.display = 'none';
    }

    movies.forEach(movie => {
        const { title, poster_path, vote_average, id, release_date } = movie;
        const year = release_date ? release_date.split('-')[0] : '';
        const card = document.createElement('div');
        card.classList.add('movie-card');
        
        const actionButton = isWatchlistPage 
            ? `<button class="btn-remove" onclick="removeFromWatchlist(${id})">
                    <i class="fas fa-trash"></i> Remove
               </button>`
            : `<button class="btn-watchlist-add" onclick="saveToWatchlist(${id})">
                    <i class="fas fa-plus"></i> Watchlist
               </button>`;

        card.innerHTML = `
            <img src="${poster_path ? IMG_URL + poster_path : 'https://via.placeholder.com/500x750?text=No+Poster'}" alt="${title}">
            <div class="movie-card-info">
                <h4>${title}</h4>
                <p><i class="fas fa-star" style="color: gold;"></i> ${vote_average} | ${year}</p>
                ${actionButton}
            </div>
        `;
        movieGrid.appendChild(card);
    });
}


async function initHome() {
    if (!heroSlider) return;
    
    const trending = await fetchData('/trending/movie/week');
    if (trending) {
        displayHero(trending.results.slice(0, 5));
        displayMovies(trending.results);
    }
}

function displayHero(movies) {
    heroSlider.innerHTML = '';
    movies.forEach((movie, index) => {
        const { title, backdrop_path, overview, id } = movie;
        const div = document.createElement('div');
        div.className = `hero-item ${index === 0 ? 'active' : ''}`;
        div.innerHTML = `
            <div class="hero-overlay"></div>
            <img src="${BACKDROP_URL + backdrop_path}" class="hero-img">
            <div class="hero-content">
                <h1 class="hero-title">${title}</h1>
                <p class="hero-desc">${overview.substring(0, 150)}...</p>
                <button class="btn-list" onclick="saveToWatchlist(${id}, true)">
                    <i class="fas fa-plus"></i> Add to Watchlist
                </button>
            </div>
        `;
        heroSlider.appendChild(div);
    });
}


async function initCategories() {
    if (!genreList) return;

    const data = await fetchData('/genre/movie/list');
    data.genres.forEach(genre => {
        const btn = document.createElement('button');
        btn.className = 'genre-btn';
        btn.innerText = genre.name;
        btn.onclick = () => {
            document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            loadGenreMovies(genre.id, genre.name);
        };
        genreList.appendChild(btn);
    });

    loadGenreMovies('', 'All Movies');
}

async function loadGenreMovies(id, name) {
    const endpoint = id ? `/discover/movie?with_genres=${id}` : '/movie/popular';
    const data = await fetchData(endpoint);
    document.getElementById('category-name').innerText = name;
    displayMovies(data.results);
}


function saveToWatchlist(id, fromHero = false) {
    const movie = currentMovies.find(m => m.id === id);
    if (!movie) {
        alert("Please try again in a moment...");
        return;
    }

    let watchlist = JSON.parse(localStorage.getItem('myWatchlist')) || [];
    if (!watchlist.some(m => m.id === id)) {
        watchlist.push(movie);
        localStorage.setItem('myWatchlist', JSON.stringify(watchlist));
        alert("Added to Watchlist! ✅");
    } else {
        alert("Already in Watchlist! 😊");
    }
}

function loadWatchlistPage() {
    if (movieGrid && !heroSlider && !genreList) {
        const watchlist = JSON.parse(localStorage.getItem('myWatchlist')) || [];
        displayMovies(watchlist, true); 
    }
}

function removeFromWatchlist(id) {
    let watchlist = JSON.parse(localStorage.getItem('myWatchlist')) || [];
    
    watchlist = watchlist.filter(movie => movie.id !== id);
    
    localStorage.setItem('myWatchlist', JSON.stringify(watchlist));
    
    displayMovies(watchlist, true);
}


if (searchInput) {
    searchInput.onkeyup = async (e) => {
        if (e.key === 'Enter' && searchInput.value) {
            const data = await fetchData(`/search/movie?query=${searchInput.value}`);
            
            const sectionName = document.getElementById('section-name');
            if (sectionName) {
                sectionName.innerHTML = `<i class="fas fa-search"></i> Results for: "${searchInput.value}"`;
            }
            
            if (data && data.results) {
                displayMovies(data.results);
                
                setTimeout(() => {
                    const contentSection = document.getElementById('content-title') || document.getElementById('section-name');
                    if (contentSection) {
                        contentSection.scrollIntoView({ 
                            behavior: 'smooth',
                            block: 'start'     
                        });
                    }
                }, 100);
            }
        }
    };
}

window.onload = () => {
    if (heroSlider) {
        initHome();
    }
    if (genreList) {
        initCategories();
    }
    if (window.location.pathname.includes('watchlist.html') || (movieGrid && !heroSlider && !genreList)) {
        loadWatchlistPage();
    }
};

const nextBtn = document.getElementById('next-hero');
const prevBtn = document.getElementById('prev-hero');

if (nextBtn && prevBtn) {
    let heroIdx = 0;
    nextBtn.onclick = () => {
        const items = document.querySelectorAll('.hero-item');
        if (items.length === 0) return;
        items[heroIdx].classList.remove('active');
        heroIdx = (heroIdx + 1) % items.length;
        items[heroIdx].classList.add('active');
    };

    prevBtn.onclick = () => {
        const items = document.querySelectorAll('.hero-item');
        if (items.length === 0) return;
        items[heroIdx].classList.remove('active');
        heroIdx = (heroIdx - 1 + items.length) % items.length;
        items[heroIdx].classList.add('active');
    };
    
    setInterval(() => nextBtn.click(), 5000);
}