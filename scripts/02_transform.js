// scripts/02_transform.js
// Запуск: mongosh "ВАШ_URI" --file scripts/02_transform.js

// 1. Створення нової колекції tracks
db = db.getSiblingDB("spotify");
db.tracks.drop(); // видалення старої колекції tracks, якщо вона існує

// Запуск агрегації
db.tracks_raw.aggregate([
  // 2. Проєкція полів
  {
    $project: {
      _id: 0,
      track_id: 1,
      track_name: 1,
      album_name: 1,
      explicit: 1,
      popularity: 1,
      duration_ms: 1,
      track_genre: 1,
      artists_raw: "$artists",

      // тимчасово передаємо фічі далі для формування об'єкта далі
      danceability: 1,
      energy: 1,
      loudness: 1,
      speechiness: 1,
      acousticness: 1,
      instrumentalness: 1,
      liveness: 1,
      valence: 1,
      tempo: 1,
      key: 1,
      mode: 1,
      time_signature: 1,
    },
  },

  {
    $addFields: {
      // 3. Перетворення артистів: розбиття рядка по ";" та очищення від пробілів
      artists: {
        $map: {
          input: { $split: ["$artists_raw", ";"] },
          as: "artist",
          in: { $trim: { input: "$$artist" } },
        },
      },

      // 4. Формування аудіо-характеристик та обчислюваних полів
      audio_features: {
        danceability: "$danceability",
        energy: "$energy",
        loudness: "$loudness",
        speechiness: "$speechiness",
        acousticness: "$acousticness",
        instrumentalness: "$instrumentalness",
        liveness: "$liveness",
        valence: "$valence",
        tempo: "$tempo",
        key: "$key",
        mode: "$mode",
        time_signature: "$time_signature",
      },

      // поле duration_sec (округлене до одного знака)
      duration_sec: {
        $round: [{ $divide: ["$duration_ms", 1000] }, 1],
      },

      // popularity_tier (high/medium/low)
      popularity_tier: {
        $switch: {
          branches: [
            { case: { $gte: ["$popularity", 70] }, then: "high" },
            { case: { $gte: ["$popularity", 40] }, then: "medium" },
          ],
          default: "low",
        },
      },
    },
  },

  // 5. Очищення зайвих полів
  {
    $unset: [
      "artists_raw",
      "danceability",
      "energy",
      "loudness",
      "speechiness",
      "acousticness",
      "instrumentalness",
      "liveness",
      "valence",
      "tempo",
      "key",
      "mode",
      "time_signature",
    ],
  },

  // 6. Збереження результату
  {
    $out: "tracks",
  },
]);

// 7. Перевірка результату

const totalDocuments = db.tracks.countDocuments({});
print(`Кількість документів у колекції 'tracks': ${totalDocuments}`);

print(`\nПриклад фінального документа:`);
printjson(db.tracks.findOne());

/*
Кількість документів у колекції 'tracks': 113999

Приклад фінального документа:
{
  _id: ObjectId('6a1835e462a0314665b15e87'),
  track_id: '5SuOikwiRyPMVoIQDJUgSV',
  album_name: 'Comedy',
  track_name: 'Comedy',
  popularity: 73,
  duration_ms: 230666,
  explicit: false,
  track_genre: 'acoustic',
  artists: [
    'Gen Hoshino'
  ],
  audio_features: {
    danceability: 0.676,
    energy: 0.461,
    loudness: -6.746,
    speechiness: 0.143,
    acousticness: 0.0322,
    instrumentalness: 0.00000101,
    liveness: 0.358,
    valence: 0.715,
    tempo: 87.917,
    key: 1,
    mode: 0,
    time_signature: 4
  },
  duration_sec: 230.7,
  popularity_tier: 'high'
}
*/
