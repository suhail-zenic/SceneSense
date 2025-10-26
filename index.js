const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const { ShazamAPI, ACRCloudAPI, TMDBAPI, SpotifyAPI } = require('./api-helpers');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('uploads'));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp3|mp4|wav|m4a|avi|mov|wmv|flv|webm/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only audio and video files are allowed!'));
    }
  }
});

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Movie Finder API is running' });
});

// Audio identification endpoint
app.post('/api/identify/audio', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file uploaded' });
    }

    const audioPath = req.file.path;
    
    // Here you would integrate with audio identification services
    // For now, we'll return a mock response
    const result = await identifyAudio(audioPath);
    
    // Clean up uploaded file
    fs.unlinkSync(audioPath);
    
    res.json(result);
  } catch (error) {
    console.error('Audio identification error:', error);
    res.status(500).json({ error: 'Failed to identify audio' });
  }
});

// Video identification endpoint
app.post('/api/identify/video', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded' });
    }

    const videoPath = req.file.path;
    
    // Here you would integrate with video identification services
    const result = await identifyVideo(videoPath);
    
    // Clean up uploaded file
    fs.unlinkSync(videoPath);
    
    res.json(result);
  } catch (error) {
    console.error('Video identification error:', error);
    res.status(500).json({ error: 'Failed to identify video' });
  }
});

// Text-based search endpoint
app.post('/api/search/text', async (req, res) => {
  try {
    const { query, type } = req.body; // type: 'movie' or 'song'
    
    if (!query) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const results = await searchByText(query, type);
    res.json(results);
  } catch (error) {
    console.error('Text search error:', error);
    res.status(500).json({ error: 'Failed to search' });
  }
});

// Initialize API clients
const shazamAPI = process.env.SHAZAM_API_KEY ? new ShazamAPI(process.env.SHAZAM_API_KEY) : null;
const acrCloudAPI = process.env.ACRCLOUD_ACCESS_KEY && process.env.ACRCLOUD_ACCESS_SECRET 
  ? new ACRCloudAPI(process.env.ACRCLOUD_ACCESS_KEY, process.env.ACRCLOUD_ACCESS_SECRET) : null;
const tmdbAPI = process.env.TMDB_API_KEY ? new TMDBAPI(process.env.TMDB_API_KEY) : null;
const spotifyAPI = process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET 
  ? new SpotifyAPI(process.env.SPOTIFY_CLIENT_ID, process.env.SPOTIFY_CLIENT_SECRET) : null;

// Audio identification function
async function identifyAudio(audioPath) {
  try {
    const audioBuffer = fs.readFileSync(audioPath);
    let results = [];

    // Try Shazam first
    if (shazamAPI) {
      try {
        const shazamResult = await shazamAPI.identifySong(audioBuffer);
        if (shazamResult.track) {
          results.push({
            id: `shazam_${Date.now()}`,
            type: 'audio',
            title: shazamResult.track.title,
            artist: shazamResult.track.subtitle,
            album: shazamResult.track.sections?.[0]?.metadata?.[0]?.text,
            confidence: 0.9,
            duration: shazamResult.track.duration,
            releaseYear: shazamResult.track.year
          });
        }
      } catch (error) {
        console.log('Shazam API not available or failed');
      }
    }

    // Try ACRCloud as fallback
    if (results.length === 0 && acrCloudAPI) {
      try {
        const acrResult = await acrCloudAPI.identifyAudio(audioBuffer);
        if (acrResult.status.code === 0 && acrResult.metadata?.music?.[0]) {
          const music = acrResult.metadata.music[0];
          results.push({
            id: `acr_${Date.now()}`,
            type: 'audio',
            title: music.title,
            artist: music.artists?.[0]?.name,
            album: music.album?.name,
            confidence: music.score / 100,
            duration: music.duration_ms / 1000,
            releaseYear: music.release_date?.split('-')[0]
          });
        }
      } catch (error) {
        console.log('ACRCloud API not available or failed');
      }
    }

    // Fallback to mock data if no APIs are configured
    if (results.length === 0) {
      results = [{
        id: `mock_${Date.now()}`,
        type: 'audio',
        title: "Sample Song",
        artist: "Sample Artist",
        album: "Sample Album",
        confidence: 0.95,
        duration: 180,
        releaseYear: 2023
      }];
    }

    return {
      success: true,
      type: 'audio',
      results: results
    };
  } catch (error) {
    console.error('Audio identification error:', error);
    throw error;
  }
}

// Video identification function
async function identifyVideo(videoPath) {
  try {
    // For now, we'll extract audio from video and use audio identification
    // In a real implementation, you'd use FFmpeg to extract audio
    // and then call the audio identification function
    
    // Mock implementation - replace with actual video processing
    const results = [{
      id: `video_${Date.now()}`,
      type: 'video',
      title: "Sample Movie",
      year: 2023,
      director: "Sample Director",
      genre: "Action",
      confidence: 0.88,
      sceneDescription: "Action sequence with explosions"
    }];

    return {
      success: true,
      type: 'video',
      results: results
    };
  } catch (error) {
    console.error('Video identification error:', error);
    throw error;
  }
}

// Text-based search function
async function searchByText(query, type) {
  try {
    let results = [];

    if (type === 'movie' && tmdbAPI) {
      try {
        const tmdbResult = await tmdbAPI.searchMovies(query);
        results = tmdbResult.results.slice(0, 5).map(movie => ({
          id: `tmdb_${movie.id}`,
          type: 'text',
          title: movie.title,
          year: new Date(movie.release_date).getFullYear(),
          plot: movie.overview,
          genre: movie.genre_ids?.join(', '), // You'd need to map genre IDs to names
          confidence: movie.popularity / 1000 // Convert popularity to confidence score
        }));
      } catch (error) {
        console.log('TMDB API not available or failed');
      }
    } else if (type === 'song' && spotifyAPI) {
      try {
        const spotifyResult = await spotifyAPI.searchTracks(query);
        results = spotifyResult.tracks.items.slice(0, 5).map(track => ({
          id: `spotify_${track.id}`,
          type: 'text',
          title: track.name,
          artist: track.artists[0]?.name,
          album: track.album?.name,
          year: new Date(track.album?.release_date).getFullYear(),
          duration: track.duration_ms / 1000,
          confidence: track.popularity / 100
        }));
      } catch (error) {
        console.log('Spotify API not available or failed');
      }
    }

    // Fallback to mock data if no APIs are configured
    if (results.length === 0) {
      results = type === 'movie' ? [
        {
          id: `mock_movie_${Date.now()}`,
          type: 'text',
          title: "The Matrix",
          year: 1999,
          director: "The Wachowskis",
          genre: "Sci-Fi",
          plot: "A computer hacker learns about the true nature of reality"
        },
        {
          id: `mock_movie_${Date.now() + 1}`,
          type: 'text',
          title: "Inception",
          year: 2010,
          director: "Christopher Nolan",
          genre: "Sci-Fi",
          plot: "A thief who steals corporate secrets through dream-sharing technology"
        }
      ] : [
        {
          id: `mock_song_${Date.now()}`,
          type: 'text',
          title: "Bohemian Rhapsody",
          artist: "Queen",
          year: 1975,
          album: "A Night at the Opera",
          genre: "Rock"
        },
        {
          id: `mock_song_${Date.now() + 1}`,
          type: 'text',
          title: "Hotel California",
          artist: "Eagles",
          year: 1976,
          album: "Hotel California",
          genre: "Rock"
        }
      ];
    }

    return {
      success: true,
      type: type,
      query: query,
      results: results
    };
  } catch (error) {
    console.error('Text search error:', error);
    throw error;
  }
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
