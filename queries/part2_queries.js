// queries/part2_queries.js
// Запуск: mongosh "ВАШ_URI" --file queries/part2_queries.js

db = db.getSiblingDB("spotify");

// Завдання 1. Треки для вечірки
print("Завдання 1. Треки для вечірки");

const partyQuery = {
  "audio_features.danceability": { $gt: 0.7 },
  "audio_features.energy": { $gt: 0.7 },
  duration_ms: { $gte: 180000, $lte: 300000 },
};

const totalParty = db.tracks.countDocuments(partyQuery);
print(`Загальна кількість треків: ${totalParty}`);
print("Приклад:");
printjson(db.tracks.findOne(partyQuery));

// Завдання 2. Виконавці, у яких усі треки популярні
print("\nЗавдання 2. Список популярних виконавців (ТОП-20)");

const popularArtists = db.tracks
  .aggregate([
    { $unwind: "$artists" },
    {
      $group: {
        _id: "$artists",
        track_count: { $sum: 1 },
        min_popularity: { $min: "$popularity" },
        avg_popularity: { $avg: "$popularity" },
      },
    },
    {
      $match: {
        track_count: { $gte: 3 },
        min_popularity: { $gte: 60 },
      },
    },
    { $sort: { avg_popularity: -1 } },
    { $limit: 20 },
    {
      $project: {
        _id: 0,
        artist: "$_id",
        track_count: 1,
        min_popularity: 1,
        avg_popularity: { $round: ["$avg_popularity", 1] },
      },
    },
  ])
  .toArray();

popularArtists.forEach((art, index) => {
  print(
    `   ${String(index + 1).padStart(2, " ")}. ${art.artist.padEnd(30, " ")} | Треків: ${art.track_count} | Мін. поп: ${art.min_popularity} | Сер. поп: ${art.avg_popularity}`,
  );
});

// 📈 Завдання 3. Нетипові треки
print("\nЗавдання 3. Нетипові треки з аномальним темпом за жанрами");

// Знаходимо нетипові жанри та відображаємо 3 перші з них і приклад однієї пісні
const outlierTracks = db.tracks
  .aggregate([
    {
      $group: {
        _id: "$track_genre",
        avg_tempo: { $avg: "$audio_features.tempo" },
        std_tempo: { $stdDevPop: "$audio_features.tempo" },
        tracks: {
          $push: {
            _id: "$_id",
            track_name: "$track_name",
            popularity: "$popularity",
            artists: "$artists",
            tempo: "$audio_features.tempo",
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        genre: "$_id",
        avg_tempo: { $round: ["$avg_tempo", 1] },
        outlier_threshold: {
          $round: [
            { $add: ["$avg_tempo", { $multiply: [2, "$std_tempo"] }] },
            1,
          ],
        },
        filtered_tracks: {
          $filter: {
            input: "$tracks",
            as: "t",
            cond: {
              $gt: [
                "$$t.tempo",
                { $add: ["$avg_tempo", { $multiply: [2, "$std_tempo"] }] },
              ],
            },
          },
        },
      },
    },
    {
      $project: {
        genre: 1,
        avg_tempo: 1,
        outlier_threshold: 1,
        // Виводимо загальну кількість треків у жанрі
        total_outlier_tracks: { $size: "$filtered_tracks" },
        // Повертаємо першу пісню
        outlier_tracks: {
          $map: {
            input: { $slice: ["$filtered_tracks", 1] },
            as: "ot",
            in: {
              _id: "$$ot._id",
              track_name: "$$ot.track_name",
              popularity: "$$ot.popularity",
              artists: "$$ot.artists",
              audio_features: {
                tempo: "$$ot.tempo",
              },
            },
          },
        },
      },
    },
    { $limit: 3 },
  ])
  .toArray();

printjson(outlierTracks);

// Завдання 4. Треки для фонової роботи
print("\nЗавдання 4. Треки для фонової роботи");

const backgroundQuery = {
  "audio_features.loudness": { $lt: -10 },
  "audio_features.speechiness": { $lt: 0.1 },
  "audio_features.instrumentalness": { $gt: 0.5 },
  explicit: false,
};

const totalBackground = db.tracks.countDocuments(backgroundQuery);
print(`Загальна кількість треків: ${totalBackground}`);
print("Приклад:");
printjson(db.tracks.findOne(backgroundQuery));

/*
Завдання 1. Треки для вечірки
Загальна кількість треків: 7311
Приклад:
{
  _id: ObjectId('6a18534162a0314665b31dd6'),
  track_id: '4LbWtBkN82ZRhz9jqzgrb3',
  album_name: 'Hold On (Remix)',
  track_name: 'Hold On - Remix',
  popularity: 56,
  duration_ms: 188133,
  explicit: false,
  track_genre: 'acoustic',
  artists: [
    'Chord Overstreet',
    'Deepend'
  ],
  audio_features: {
    danceability: 0.755,
    energy: 0.78,
    loudness: -6.084,
    speechiness: 0.0327,
    acousticness: 0.124,
    instrumentalness: 0.0000283,
    liveness: 0.121,
    valence: 0.387,
    tempo: 120.004,
    key: 2,
    mode: 1,
    time_signature: 4
  },
  duration_sec: 188.1,
  popularity_tier: 'medium'
}


Завдання 2. Список популярних виконавців (ТОП-20)
    1. Harry Styles                   | Треків: 3 | Мін. поп: 89 | Сер. поп: 92
    2. Luar La L                      | Треків: 4 | Мін. поп: 90 | Сер. поп: 90.5
    3. Olivia Rodrigo                 | Треків: 5 | Мін. поп: 86 | Сер. поп: 87.4
    4. BYOR                           | Треків: 4 | Мін. поп: 87 | Сер. поп: 87
    5. IVE                            | Треків: 3 | Мін. поп: 79 | Сер. поп: 84
    6. Måneskin                       | Треків: 12 | Мін. поп: 76 | Сер. поп: 83.7
    7. Lil Nas X                      | Треків: 11 | Мін. поп: 77 | Сер. поп: 83.5
    8. Morgan Wallen                  | Треків: 3 | Мін. поп: 81 | Сер. поп: 83.3
    9. One Direction                  | Треків: 5 | Мін. поп: 80 | Сер. поп: 83
   10. TV Girl                        | Треків: 5 | Мін. поп: 80 | Сер. поп: 82
   11. Mac DeMarco                    | Треків: 4 | Мін. поп: 81 | Сер. поп: 81.5
   12. Cults                          | Треків: 3 | Мін. поп: 81 | Сер. поп: 81.3
   13. Ricky Montgomery               | Треків: 4 | Мін. поп: 79 | Сер. поп: 80.5
   14. Luke Combs                     | Треків: 3 | Мін. поп: 79 | Сер. поп: 80.3
   15. Declan McKenna                 | Треків: 3 | Мін. поп: 80 | Сер. поп: 80
   16. Joy Again                      | Треків: 3 | Мін. поп: 80 | Сер. поп: 80
   17. Mora                           | Треків: 7 | Мін. поп: 69 | Сер. поп: 79.7
   18. Maroon 5                       | Треків: 3 | Мін. поп: 70 | Сер. поп: 79.7
   19. Beach Bunny                    | Треків: 7 | Мін. поп: 73 | Сер. поп: 79.4
   20. Gigi D'Agostino                | Треків: 3 | Мін. поп: 79 | Сер. поп: 79


Завдання 3. Нетипові треки з аномальним темпом за жанрами
[
  {
    genre: 'garage',
    avg_tempo: 127,
    outlier_threshold: 184.6,
    total_outlier_tracks: 24,
    outlier_tracks: [
      {
        _id: ObjectId('6a18534762a0314665b3b24f'),
        track_name: 'I Ain’t Quite Where I Think I Am',
        popularity: 63,
        artists: [
          'Arctic Monkeys'
        ],
        audio_features: {
          tempo: 192.685
        }
      }
    ]
  },
  {
    genre: 'samba',
    avg_tempo: 118.1,
    outlier_threshold: 176.2,
    total_outlier_tracks: 17,
    outlier_tracks: [
      {
        _id: ObjectId('6a18534f62a0314665b494d8'),
        track_name: 'O Pato',
        popularity: 49,
        artists: [
          'MPB4'
        ],
        audio_features: {
          tempo: 204.767
        }
      }
    ]
  },
  {
    genre: 'jazz',
    avg_tempo: 112.6,
    outlier_threshold: 175.9,
    total_outlier_tracks: 53,
    outlier_tracks: [
      {
        _id: ObjectId('6a18534962a0314665b417d2'),
        track_name: 'Me and Mrs. Jones',
        popularity: 2,
        artists: [
          'Michael Bublé'
        ],
        audio_features: {
          tempo: 198.154
        }
      }
    ]
  }
]

Завдання 4. Треки для фонової роботи
Загальна кількість треків: 9324
Приклад:
{
  _id: ObjectId('6a18534162a0314665b31e06'),
  track_id: '7x4b0UccXSKBWxWmjcrG2T',
  album_name: 'Montage Of Heck: The Home Recordings',
  track_name: 'And I Love Her',
  popularity: 66,
  duration_ms: 124933,
  explicit: false,
  track_genre: 'acoustic',
  artists: [
    'Kurt Cobain'
  ],
  audio_features: {
    danceability: 0.616,
    energy: 0.282,
    loudness: -15.317,
    speechiness: 0.0331,
    acousticness: 0.983,
    instrumentalness: 0.833,
    liveness: 0.13,
    valence: 0.435,
    tempo: 96.638,
    key: 1,
    mode: 1,
    time_signature: 4
  },
  duration_sec: 124.9,
  popularity_tier: 'medium'
}
*/
