// part4_indexes.js
// Запуск: mongosh "ВАШ_URI" --file part4_indexes.js

db = db.getSiblingDB("spotify");

// Завдання 1. Аналіз запиту та індексація (Правило ESR)
print("Завдання 1. Аналіз запиту та індексація (Правило ESR)");
print("\nАналіз плану виконання БЕЗ індексів:");

const query1 = {
  track_genre: "pop",
  "audio_features.danceability": { $gte: 0.7 },
};
const sort1 = { popularity: -1 };

const explainBefore = db.tracks
  .find(query1)
  .sort(sort1)
  .explain("executionStats");

print(
  `Початковий Stage (winningPlan): ${explainBefore.queryPlanner.winningPlan.stage}`,
);
if (explainBefore.executionStats) {
  print(
    `Скановано документів (totalDocsExamined): ${explainBefore.executionStats.totalDocsExamined}`,
  );
  print(
    `Час виконання (executionTimeMillis): ${explainBefore.executionStats.executionTimeMillis} мс`,
  );
}

print("\nСтворення оптимального складеного індексу за правилом ESR");
// Поля: Equality (track_genre) -> Sort (popularity) -> Range (audio_features.danceability)
db.tracks.createIndex(
  {
    track_genre: 1,
    popularity: -1,
    "audio_features.danceability": 1,
  },
  { name: "idx_genre_equality_popularity_sort_dance_range" },
);

print("\nПовторний аналіз ПІСЛЯ створення індексу:");
const explainAfter = db.tracks
  .find(query1)
  .sort(sort1)
  .explain("executionStats");

print(
  `Новий Stage (winningPlan): ${explainAfter.queryPlanner.winningPlan.stage}`,
);
if (explainAfter.executionStats) {
  print(
    `Скановано ключів індексу (totalKeysExamined): ${explainAfter.executionStats.totalKeysExamined}`,
  );
  print(
    `Скановано документів (totalDocsExamined): ${explainAfter.executionStats.totalDocsExamined}`,
  );
  print(
    `Новий час виконання (executionTimeMillis): ${explainAfter.executionStats.executionTimeMillis} мс`,
  );
}

// Завдання 2. Індекс для полів фонової роботи
print("\nЗавдання 2. Індекс для полів фонової роботи");

db.tracks.createIndex(
  {
    "audio_features.instrumentalness": 1,
    "audio_features.speechiness": 1,
    explicit: 1,
  },
  { name: "idx_background_work_features" },
);

const explainTask2 = db.tracks
  .find({
    "audio_features.instrumentalness": { $gt: 0.5 },
    "audio_features.speechiness": { $lt: 0.1 },
    explicit: false,
  })
  .explain("queryPlanner");

print("\nФрагмент коду, що підтверджує роботу індексу");
printjson(explainTask2.queryPlanner.winningPlan);

/*
Завдання 1. Аналіз запиту та індексація (Правило ESR)

Аналіз плану виконання БЕЗ індексів:
Початковий Stage (winningPlan): SORT
Скановано документів (totalDocsExamined): 113999
Час виконання (executionTimeMillis): 95 мс

Створення оптимального складеного індексу за правилом ESR

Повторний аналіз ПІСЛЯ створення індексу:
Новий Stage (winningPlan): FETCH
Скановано ключів індексу (totalKeysExamined): 412
Скановано документів (totalDocsExamined): 354
Новий час виконання (executionTimeMillis): 1 мс

Завдання 2. Індекс для полів фонової роботи

Фрагмент коду, що підтверджує роботу індексу
{
  isCached: false,
  stage: 'FETCH',
  inputStage: {
    stage: 'IXSCAN',
    keyPattern: {
      'audio_features.instrumentalness': 1,
      'audio_features.speechiness': 1,
      explicit: 1
    },
    indexName: 'idx_background_work_features',
    isMultiKey: false,
    multiKeyPaths: {
      'audio_features.instrumentalness': [],
      'audio_features.speechiness': [],
      explicit: []
    },
    isUnique: false,
    isSparse: false,
    isPartial: false,
    indexVersion: 2,
    direction: 'forward',
    indexBounds: {
      'audio_features.instrumentalness': [
        '(0.5, inf.0]'
      ],
      'audio_features.speechiness': [
        '[-inf.0, 0.1)'
      ],
      explicit: [
        '[false, false]'
      ]
    }
  }
}
*/
