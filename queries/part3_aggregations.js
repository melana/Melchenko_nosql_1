// part3_aggregations.js
// Запуск: mongosh "ВАШ_URI" --file queries/part3_aggregations.js

db = db.getSiblingDB("spotify");

// Завдання 1. Топ-10 виконавців за середньою популярністю
print("Завдання 1. ТОП-10 виконавців за середньою популярністю");

const topArtists = db.tracks
  .aggregate([
    { $unwind: "$artists" },
    {
      $group: {
        _id: "$artists",
        track_count: { $sum: 1 },
        avg_popularity: { $avg: "$popularity" },
      },
    },
    // Фільтруємо: залишаємо тих, у кого 5 або більше треків
    { $match: { track_count: { $gte: 5 } } },
    { $sort: { avg_popularity: -1 } },
    // Беремо топ-10
    { $limit: 10 },
    {
      $project: {
        _id: 0,
        artist: "$_id",
        avg_popularity: { $round: ["$avg_popularity", 1] },
      },
    },
  ])
  .toArray();

topArtists.forEach((art, index) => {
  print(
    `   ${String(index + 1).padStart(2, " ")}. ${art.artist.padEnd(30, " ")} | Середня популярність: ${art.avg_popularity}`,
  );
});

// Завдання 2. Розподіл треків за настроєм
print("\nЗавдання 2. Розподіл треків за настроєм");

const moodDistribution = db.tracks
  .aggregate([
    // Класифікуємо кожен трек за категоріями настрою (поріг розбиття — 0.5)
    {
      $project: {
        mood: {
          $switch: {
            branches: [
              {
                case: {
                  $and: [
                    { $gte: ["$audio_features.valence", 0.5] },
                    { $gte: ["$audio_features.energy", 0.5] },
                  ],
                },
                then: "happy",
              },
              {
                case: {
                  $and: [
                    { $lt: ["$audio_features.valence", 0.5] },
                    { $gte: ["$audio_features.energy", 0.5] },
                  ],
                },
                then: "angry",
              },
              {
                case: {
                  $and: [
                    { $gte: ["$audio_features.valence", 0.5] },
                    { $lt: ["$audio_features.energy", 0.5] },
                  ],
                },
                then: "calm",
              },
            ],
            default: "sad",
          },
        },
      },
    },
    // Групуємо за настроєм та рахуємо кількість
    {
      $group: {
        _id: "$mood",
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
  ])
  .toArray();

print("   " + "Категорія настрою".padEnd(20, " ") + " | Кількість треків");
print("   " + "—".repeat(38));
moodDistribution.forEach((m) => {
  print(`   ${m._id.padEnd(20, " ")} | ${m.count}`);
});

// Завдання 3. Найбільш «танцювальний» жанр
print("\nЗавдання 3. Найбільш «танцювальний» жанр");

const danceableGenres = db.tracks
  .aggregate([
    // Групуємо треки за жанрами та вираховуємо середні показники
    {
      $group: {
        _id: "$track_genre",
        avg_danceability: { $avg: "$audio_features.danceability" },
        avg_energy: { $avg: "$audio_features.energy" },
        avg_valence: { $avg: "$audio_features.valence" },
        track_count: { $sum: 1 },
      },
    },
    // Відфільтровуємо жанри, де менше 100 треків
    { $match: { track_count: { $gte: 100 } } },
    // Сортуємо за танцювальністю від найбільшої
    { $sort: { avg_danceability: -1 } },
    {
      $project: {
        _id: 0,
        genre: "$_id",
        avg_danceability: { $round: ["$avg_danceability", 3] },
        avg_energy: { $round: ["$avg_energy", 3] },
        avg_valence: { $round: ["$avg_valence", 3] },
        track_count: 1,
      },
    },
  ])
  .toArray();

// Виводимо лідера та загальну статистику
if (danceableGenres.length > 0) {
  const leader = danceableGenres[0];
  print(
    `Переможець: Жанр "${leader.genre.toUpperCase()}" найкраще підходить для танців\n`,
  );

  print("ТОП-5 танцювальних жанрів:");
  danceableGenres.slice(0, 5).forEach((g, index) => {
    print(`   ${index + 1}. Жанр: ${g.genre.toUpperCase()}`);
    print(`Середня танцювальність (avg_danceability) : ${g.avg_danceability}`);
    print(`Середня енергія (avg_energy): ${g.avg_energy}`);
    print(`Середня позитивність (avg_valence): ${g.avg_valence}`);
    print(`Загальна кількість треків у жанрі: ${g.track_count}\n`);
  });
} else {
  print("Жанрів, що задовольняють умови фільтрації, не знайдено.");
}

/*
Завдання 1. ТОП-10 виконавців за середньою популярністю
    1. Olivia Rodrigo                 | Середня популярність: 87.4
    2. Måneskin                       | Середня популярність: 83.7
    3. Lil Nas X                      | Середня популярність: 83.5
    4. One Direction                  | Середня популярність: 83
    5. TV Girl                        | Середня популярність: 82
    6. Bomba Estéreo                  | Середня популярність: 81.5
    7. Mora                           | Середня популярність: 79.7
    8. Beach Bunny                    | Середня популярність: 79.4
    9. Mitski                         | Середня популярність: 78.9
   10. Jhay Cortez                    | Середня популярність: 78.7

Завдання 2. Розподіл треків за настроєм
   Категорія настрою    | Кількість треків
   ——————————————————————————————————————
   happy                | 43404
   angry                | 38761
   sad                  | 23086
   calm                 | 8748

Завдання 3. Найбільш «танцювальний» жанр
Переможець: Жанр "KIDS" найкраще підходить для танців

ТОП-5 танцювальних жанрів:
   1. Жанр: KIDS
Середня танцювальність (avg_danceability) : 0.779
Середня енергія (avg_energy): 0.613
Середня позитивність (avg_valence): 0.681
Загальна кількість треків у жанрі: 1000

   2. Жанр: CHICAGO-HOUSE
Середня танцювальність (avg_danceability) : 0.766
Середня енергія (avg_energy): 0.733
Середня позитивність (avg_valence): 0.587
Загальна кількість треків у жанрі: 1000

   3. Жанр: REGGAETON
Середня танцювальність (avg_danceability) : 0.759
Середня енергія (avg_energy): 0.739
Середня позитивність (avg_valence): 0.643
Загальна кількість треків у жанрі: 1000

   4. Жанр: LATINO
Середня танцювальність (avg_danceability) : 0.757
Середня енергія (avg_energy): 0.732
Середня позитивність (avg_valence): 0.63
Загальна кількість треків у жанрі: 1000

   5. Жанр: REGGAE
Середня танцювальність (avg_danceability) : 0.745
Середня енергія (avg_energy): 0.726
Середня позитивність (avg_valence): 0.648
Загальна кількість треків у жанрі: 1000
*/
