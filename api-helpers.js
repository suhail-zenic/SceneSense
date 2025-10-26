// API Integration Helper
// This file contains helper functions for integrating with various APIs

const axios = require('axios');

// Shazam API Integration
class ShazamAPI {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://shazam.p.rapidapi.com';
  }

  async identifySong(audioBuffer) {
    try {
      const response = await axios.post(
        `${this.baseURL}/songs/detect`,
        audioBuffer,
        {
          headers: {
            'X-RapidAPI-Key': this.apiKey,
            'X-RapidAPI-Host': 'shazam.p.rapidapi.com',
            'Content-Type': 'audio/mpeg'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error('Shazam API error:', error);
      throw error;
    }
  }
}

// ACRCloud API Integration
class ACRCloudAPI {
  constructor(accessKey, accessSecret) {
    this.accessKey = accessKey;
    this.accessSecret = accessSecret;
    this.baseURL = 'https://identify-us-west-2.acrcloud.com';
  }

  async identifyAudio(audioBuffer) {
    try {
      const formData = new FormData();
      formData.append('sample', audioBuffer);
      formData.append('sample_bytes', audioBuffer.length);
      formData.append('access_key', this.accessKey);
      formData.append('access_secret', this.accessSecret);
      formData.append('data_type', 'audio');

      const response = await axios.post(`${this.baseURL}/v1/identify`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } catch (error) {
      console.error('ACRCloud API error:', error);
      throw error;
    }
  }
}

// TMDB API Integration
class TMDBAPI {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.themoviedb.org/3';
  }

  async searchMovies(query) {
    try {
      const response = await axios.get(`${this.baseURL}/search/movie`, {
        params: {
          api_key: this.apiKey,
          query: query,
          language: 'en-US',
          page: 1,
          include_adult: false
        }
      });
      return response.data;
    } catch (error) {
      console.error('TMDB API error:', error);
      throw error;
    }
  }

  async getMovieDetails(movieId) {
    try {
      const response = await axios.get(`${this.baseURL}/movie/${movieId}`, {
        params: {
          api_key: this.apiKey,
          language: 'en-US'
        }
      });
      return response.data;
    } catch (error) {
      console.error('TMDB API error:', error);
      throw error;
    }
  }
}

// Spotify API Integration
class SpotifyAPI {
  constructor(clientId, clientSecret) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.baseURL = 'https://api.spotify.com/v1';
    this.accessToken = null;
  }

  async authenticate() {
    try {
      const response = await axios.post('https://accounts.spotify.com/api/token', 
        'grant_type=client_credentials',
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`
          }
        }
      );
      this.accessToken = response.data.access_token;
      return this.accessToken;
    } catch (error) {
      console.error('Spotify authentication error:', error);
      throw error;
    }
  }

  async searchTracks(query) {
    if (!this.accessToken) {
      await this.authenticate();
    }

    try {
      const response = await axios.get(`${this.baseURL}/search`, {
        params: {
          q: query,
          type: 'track',
          limit: 20
        },
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });
      return response.data;
    } catch (error) {
      console.error('Spotify API error:', error);
      throw error;
    }
  }
}

module.exports = {
  ShazamAPI,
  ACRCloudAPI,
  TMDBAPI,
  SpotifyAPI
};
