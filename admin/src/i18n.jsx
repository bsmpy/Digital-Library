import { createContext, useContext, useMemo, useState } from 'react'

const dictionaries = {
  uz: {
    avatar: 'Profil rasmi', retry: 'Qayta urinish', loadFailed: 'Ma’lumotlarni yuklab bo‘lmadi.', menu: 'Menyu', openMenu: 'Menyuni ochish', closeMenu: 'Menyuni yopish', backToSite: 'Saytga qaytish',
    adminPanel: 'Admin panel', dashboard: 'Boshqaruv', books: 'Kitoblar', genres: 'Janrlar', staffUsers: 'Foydalanuvchilar', activityLogs: 'Harakatlar tarixi',
    pages: 'Sahifalar', contact: "Bog'lanish", faq: "Ko'p beriladigan savollar", terms: 'Foydalanish shartlari', privacy: 'Maxfiylik siyosati', support: "Qo'llab-quvvatlash",
    logout: 'Chiqish', role: 'Rol', language: 'Til', loginTitle: 'Admin panelga kirish', email: 'Email', emailOptional: 'Email', password: 'Parol', login: 'Kirish',
    loginOrEmail: 'Login yoki email', userLogin: 'Login', loginHint: 'Login yoki email orqali kirish mumkin',
    loading: 'Yuklanmoqda...', pagination: 'Sahifalash', previous: 'Oldingi', next: 'Keyingi', perPage: 'Har sahifada', of: 'jami', saving: 'Saqlanmoqda...', save: 'Saqlash', create: 'Qo‘shish', add: 'Qo‘shish', addBook: 'Yangi kitob qo‘shish', addUser: 'Foydalanuvchi qo‘shish',
    update: 'Yangilash', edit: 'Tahrirlash', delete: 'O‘chirish', cancel: 'Bekor qilish', close: 'Yopish', search: 'Qidirish', active: 'Faol', inactive: 'Nofaol',
    searchBooks: 'Kitob, muallif yoki janr bo‘yicha qidirish', searchBooksHint: 'Qidiruv kitob nomi, muallif, tavsif va janr nomlari bo‘yicha ishlaydi.',
    searchGenres: 'Janr nomi, slug yoki ikonka bo‘yicha qidirish', searchGenresHint: 'Janrlarni UZ, RU va EN nomlari orqali topish mumkin.',
    searchUsers: 'F.I.O., login, email yoki rol bo‘yicha qidirish', searchUsersHint: 'Admin foydalanuvchilari orasidan tezkor qidiruv.',
    searchLogs: 'Obyekt yoki foydalanuvchi bo‘yicha qidirish', searchLogsHint: 'Harakatlar tarixini obyekt nomi yoki foydalanuvchi orqali toping.',
    genreStatistics: 'Janrlar bo‘yicha kitoblar statistikasi', totalBooks: 'Jami kitoblar', withoutGenre: 'Janrsiz',
    title: 'Sarlavha', description: 'Tavsif', content: 'Kontent', contactInfo: 'Aloqa ma’lumotlari', pageContent: 'Sahifa kontenti', pageAndContacts: 'Sahifa va aloqa ma’lumotlari', selectPage: 'Sahifani tanlang',
    phone: 'Telefon', address: 'Manzil', workingHours: 'Ish vaqti', gmail: 'Gmail', discord: 'Discord', github: 'GitHub', telegram: 'Telegram', instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube',
    bookForm: 'Kitob ma’lumotlari', bookList: 'Kitoblar ro‘yxati', genre: 'Janr', selectGenre: 'Janr tanlang', author: 'Muallif', permission: 'To‘liq matnga ruxsat',
    publishedYear: 'Nashr yili', bookLanguage: 'Kitob tili', pagesCount: 'Sahifalar soni', rating: 'Reyting', cover: 'Muqova', pdf: 'PDF kitob',
    openLinks: 'Ochiq havolalar orqali ko‘rsatish', openLink: 'Havola', genreForm: 'Janr ma’lumotlari', genreList: 'Janrlar ro‘yxati',
    nameUz: 'Nomi UZ', nameRu: 'Nomi RU', nameEn: 'Nomi EN', slug: 'Slug', icon: 'Ikonka', userForm: 'Foydalanuvchi ma’lumotlari', usersList: 'Foydalanuvchilar ro‘yxati',
    firstName: 'Ism', lastName: 'Familiya', middleName: 'Otasining ismi', birthDate: 'Tug‘ilgan sana', newPassword: 'Yangi parol', leaveEmptyPassword: 'Parol o‘zgarmasa bo‘sh qoldiring',
    confirmDelete: 'O‘chirishni tasdiqlaysizmi?', saved: 'Saqlandi', booksCount: 'Kitoblar', usersCount: 'Barcha foydalanuvchilar', hemisUsersCount: 'HEMIS kirganlar', authorsCount: 'Mualliflar', downloadsCount: 'Yuklab olishlar', favoritesCount: 'Tanlanganlar', lastBooks: 'Oxirgi kitoblar', noData: 'Ma’lumot yo‘q',
    adminOnly: 'Bu panel faqat adminlar uchun.', fullAccess: 'To‘liq ruxsat', previewOnly: '6 sahifa ko‘rish', leaveEmptyPdf: 'PDF almashtirilmasa bo‘sh qoldiring.',
    createdBy: 'Qo‘shgan', updatedBy: 'O‘zgartirgan', updatedAt: 'O‘zgartirilgan vaqt', createdAt: 'Qo‘shilgan vaqt', unknown: 'Noma’lum', action: 'Harakat', object: 'Obyekt', details: 'Tafsilot',
    passwordSecurity: 'Login majburiy. Parollar xavfsizlik sabab ko‘rsatilmaydi, lekin yangisini berish mumkin.', listLikeFrontend: 'Kartochkalar frontend katalog ko‘rinishida berilgan.',
    bookCardOrderNote: 'Tartib: kitob nomi, muallif, janr, tavsif, statistika, tugmalar, audit ma’lumotlari.',
    addedByLogin: 'Qo‘shgan', updatedByLogin: 'O‘zgartirgan', contactUnifiedNote: 'Barcha ma’lumotlar bitta katta blokda tahrir qilinadi.',
    role_DEVELOPER: 'DEVELOPER', role_SUPER_ADMIN: 'SUPER_ADMIN', role_ADMIN: 'ADMIN', role_KUTUBXONACHI: 'KUTUBXONACHI'
  },
  ru: {
    avatar: 'Фото профиля', retry: 'Повторить', loadFailed: 'Не удалось загрузить данные.', menu: 'Меню', openMenu: 'Открыть меню', closeMenu: 'Закрыть меню', backToSite: 'На сайт',
    adminPanel: 'Админ-панель', dashboard: 'Панель', books: 'Книги', genres: 'Жанры', staffUsers: 'Пользователи', activityLogs: 'История действий',
    pages: 'Страницы', contact: 'Контакты', faq: 'Частые вопросы', terms: 'Условия использования', privacy: 'Политика конфиденциальности', support: 'Поддержка',
    logout: 'Выйти', role: 'Роль', language: 'Язык', loginTitle: 'Вход в админ-панель', email: 'Email', emailOptional: 'Email', password: 'Пароль', login: 'Войти',
    loginOrEmail: 'Логин или email', userLogin: 'Логин', loginHint: 'Вход по логину или по email',
    loading: 'Загрузка...', pagination: 'Пагинация', previous: 'Назад', next: 'Вперёд', perPage: 'На странице', of: 'из', saving: 'Сохранение...', save: 'Сохранить', create: 'Добавить', add: 'Добавить', addBook: 'Добавить новую книгу', addUser: 'Добавить пользователя',
    update: 'Обновить', edit: 'Изменить', delete: 'Удалить', cancel: 'Отмена', close: 'Закрыть', search: 'Поиск', active: 'Активен', inactive: 'Неактивен',
    searchBooks: 'Поиск по книге, автору или жанру', searchBooksHint: 'Поиск работает по названию книги, автору, описанию и названию жанра.',
    searchGenres: 'Поиск по названию, slug или иконке жанра', searchGenresHint: 'Жанры можно искать по названиям на UZ, RU и EN.',
    searchUsers: 'Поиск по Ф.И.О., логину, email или роли', searchUsersHint: 'Быстрый поиск среди пользователей админ-панели.',
    searchLogs: 'Поиск по объекту или пользователю', searchLogsHint: 'Поиск в истории действий по объекту и пользователю.',
    genreStatistics: 'Статистика книг по жанрам', totalBooks: 'Всего книг', withoutGenre: 'Без жанра',
    title: 'Заголовок', description: 'Описание', content: 'Контент', contactInfo: 'Контактные данные', pageContent: 'Контент страницы', pageAndContacts: 'Страница и контакты', selectPage: 'Выберите страницу',
    phone: 'Телефон', address: 'Адрес', workingHours: 'Время работы', gmail: 'Gmail', discord: 'Discord', github: 'GitHub', telegram: 'Telegram', instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube',
    bookForm: 'Данные книги', bookList: 'Список книг', genre: 'Жанр', selectGenre: 'Выберите жанр', author: 'Автор', permission: 'Разрешить полный текст',
    publishedYear: 'Год издания', bookLanguage: 'Язык книги', pagesCount: 'Страниц', rating: 'Рейтинг', cover: 'Обложка', pdf: 'PDF книга',
    openLinks: 'Показывать через открытые ссылки', openLink: 'Ссылка', genreForm: 'Данные жанра', genreList: 'Список жанров',
    nameUz: 'Название UZ', nameRu: 'Название RU', nameEn: 'Название EN', slug: 'Slug', icon: 'Иконка', userForm: 'Данные пользователя', usersList: 'Список пользователей',
    firstName: 'Имя', lastName: 'Фамилия', middleName: 'Отчество', birthDate: 'Дата рождения', newPassword: 'Новый пароль', leaveEmptyPassword: 'Оставьте пустым, если пароль не меняется',
    confirmDelete: 'Подтвердить удаление?', saved: 'Сохранено', booksCount: 'Книги', usersCount: 'Все пользователи', hemisUsersCount: 'Входы через HEMIS', authorsCount: 'Авторы', downloadsCount: 'Загрузки', favoritesCount: 'Избранное', lastBooks: 'Последние книги', noData: 'Нет данных',
    adminOnly: 'Эта панель только для администраторов.', fullAccess: 'Полный доступ', previewOnly: 'Просмотр 6 страниц', leaveEmptyPdf: 'Оставьте пустым, если PDF не меняется.',
    createdBy: 'Добавил', updatedBy: 'Изменил', updatedAt: 'Время изменения', createdAt: 'Время добавления', unknown: 'Неизвестно', action: 'Действие', object: 'Объект', details: 'Детали',
    passwordSecurity: 'Логин обязателен. Пароли не показываются по безопасности, но можно задать новый.', listLikeFrontend: 'Карточки отображаются как в каталоге фронтенда.',
    bookCardOrderNote: 'Порядок: название, автор, жанр, описание, статистика, кнопки, audit-информация.',
    addedByLogin: 'Добавил', updatedByLogin: 'Изменил', contactUnifiedNote: 'Все данные редактируются в одном большом блоке.',
    role_DEVELOPER: 'DEVELOPER', role_SUPER_ADMIN: 'SUPER_ADMIN', role_ADMIN: 'ADMIN', role_KUTUBXONACHI: 'KUTUBXONACHI'
  },
  en: {
    avatar: 'Profile photo', retry: 'Try again', loadFailed: 'Could not load the data.', menu: 'Menu', openMenu: 'Open menu', closeMenu: 'Close menu', backToSite: 'Back to site',
    adminPanel: 'Admin panel', dashboard: 'Dashboard', books: 'Books', genres: 'Genres', staffUsers: 'Users', activityLogs: 'Activity logs',
    pages: 'Pages', contact: 'Contact', faq: 'FAQ', terms: 'Terms of use', privacy: 'Privacy policy', support: 'Support',
    logout: 'Logout', role: 'Role', language: 'Language', loginTitle: 'Admin panel login', email: 'Email', emailOptional: 'Email', password: 'Password', login: 'Login',
    loginOrEmail: 'Login or email', userLogin: 'Login', loginHint: 'Sign in with login or email',
    loading: 'Loading...', pagination: 'Pagination', previous: 'Previous', next: 'Next', perPage: 'Per page', of: 'of', saving: 'Saving...', save: 'Save', create: 'Add', add: 'Add', addBook: 'Add new book', addUser: 'Add user',
    update: 'Update', edit: 'Edit', delete: 'Delete', cancel: 'Cancel', close: 'Close', search: 'Search', active: 'Active', inactive: 'Inactive',
    searchBooks: 'Search by book, author, or genre', searchBooksHint: 'Searches book titles, authors, descriptions, and genre names.',
    searchGenres: 'Search by genre name, slug, or icon', searchGenresHint: 'Genres can be found by their UZ, RU, and EN names.',
    searchUsers: 'Search by name, login, email, or role', searchUsersHint: 'Quick search across admin panel users.',
    searchLogs: 'Search by object or user', searchLogsHint: 'Find activity history by object name or user.',
    genreStatistics: 'Book statistics by genre', totalBooks: 'Total books', withoutGenre: 'Without genre',
    title: 'Title', description: 'Description', content: 'Content', contactInfo: 'Contact info', pageContent: 'Page content', pageAndContacts: 'Page and contacts', selectPage: 'Select page',
    phone: 'Phone', address: 'Address', workingHours: 'Working hours', gmail: 'Gmail', discord: 'Discord', github: 'GitHub', telegram: 'Telegram', instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube',
    bookForm: 'Book details', bookList: 'Books list', genre: 'Genre', selectGenre: 'Select genre', author: 'Author', permission: 'Allow full text',
    publishedYear: 'Published year', bookLanguage: 'Book language', pagesCount: 'Pages count', rating: 'Rating', cover: 'Cover', pdf: 'PDF book',
    openLinks: 'Show with open links', openLink: 'Link', genreForm: 'Genre details', genreList: 'Genres list',
    nameUz: 'Name UZ', nameRu: 'Name RU', nameEn: 'Name EN', slug: 'Slug', icon: 'Icon', userForm: 'User details', usersList: 'Users list',
    firstName: 'First name', lastName: 'Last name', middleName: 'Middle name', birthDate: 'Birth date', newPassword: 'New password', leaveEmptyPassword: 'Leave empty if the password should not change',
    confirmDelete: 'Confirm delete?', saved: 'Saved', booksCount: 'Books', usersCount: 'All users', hemisUsersCount: 'HEMIS logins', authorsCount: 'Authors', downloadsCount: 'Downloads', favoritesCount: 'Favorites', lastBooks: 'Last books', noData: 'No data',
    adminOnly: 'This panel is only for admins.', fullAccess: 'Full access', previewOnly: '6-page preview', leaveEmptyPdf: 'Leave empty if PDF should not be changed.',
    createdBy: 'Added by', updatedBy: 'Updated by', updatedAt: 'Updated at', createdAt: 'Created at', unknown: 'Unknown', action: 'Action', object: 'Object', details: 'Details',
    passwordSecurity: 'Login is required. Passwords are hidden for security, but you can set a new one.', listLikeFrontend: 'Cards are displayed like the frontend catalog.',
    bookCardOrderNote: 'Order: title, author, genre, description, statistics, buttons, audit info.',
    addedByLogin: 'Added by', updatedByLogin: 'Updated by', contactUnifiedNote: 'All data is edited inside one full-width block.',
    role_DEVELOPER: 'DEVELOPER', role_SUPER_ADMIN: 'SUPER_ADMIN', role_ADMIN: 'ADMIN', role_KUTUBXONACHI: 'KUTUBXONACHI'
  }
}

const AdminLangContext = createContext(null)

export function AdminLangProvider({ children }) {
  const [lang, setLangState] = useState(localStorage.getItem('library_admin_lang') || 'uz')
  const setLang = (next) => {
    localStorage.setItem('library_admin_lang', next)
    setLangState(next)
  }
  const value = useMemo(() => ({ lang, setLang, t: (key) => dictionaries[lang]?.[key] || dictionaries.uz[key] || key }), [lang])
  return <AdminLangContext.Provider value={value}>{children}</AdminLangContext.Provider>
}

export function useAdminLang() {
  return useContext(AdminLangContext)
}
