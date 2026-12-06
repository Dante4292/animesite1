export function createInitialSlots(count = 30) {
  return Array.from({ length: count }, (_, idx) => {
    const id = idx + 1;
    return {
      id,
      poster: `assets/posters/${id}.webp`,
      title: `Тайтл #${id}`,
      originalTitle: '',
      rating: '',
      status: '',
      type: '',
      year: null as number | null,
      ageRating: '',
      genres: [] as string[],
      tags: [] as string[],
      source: '',
      studio: '',
      director: '',
      episodes: '',
      description: '',
      watchOrder: [] as string[],
      framesCount: 4,
      trailerUrl: '',
      shikimoriUrl: '',
      malUrl: '',
    };
  });
}
