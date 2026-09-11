from django.db import migrations, models


def create_default_pages(apps, schema_editor):
    SitePageContent = apps.get_model('catalog', 'SitePageContent')
    defaults = [
        {
            'key': 'contact',
            'title_uz': "Bog'lanish",
            'title_ru': 'Связь',
            'title_en': 'Contact',
            'description_uz': 'Kutubxona bilan bog‘lanish uchun ma’lumotlar va murojaat shakli.',
            'description_ru': 'Данные для связи с библиотекой и форма обращения.',
            'description_en': 'Library contact information and request form.',
            'content_uz': 'Savollaringiz bo‘lsa, kutubxona mas’ullari bilan bog‘lanishingiz mumkin.',
            'content_ru': 'Если у вас есть вопросы, вы можете связаться с ответственными сотрудниками библиотеки.',
            'content_en': 'For questions, you can contact the library staff.',
        },
        {
            'key': 'faq',
            'title_uz': "Ko'p beriladigan savollar",
            'title_ru': 'Часто задаваемые вопросы',
            'title_en': 'Frequently Asked Questions',
            'description_uz': 'Virtual kutubxonadan foydalanish bo‘yicha asosiy savollar.',
            'description_ru': 'Основные вопросы по использованию виртуальной библиотеки.',
            'description_en': 'Main questions about using the virtual library.',
            'content_uz': '1. Kitoblarni qanday qidiraman?\nKatalog sahifasida qidiruv va janr filtrlari orqali.\n\n2. Sevimlilarga qanday qo‘shaman?\nTizimga kirib, kitob kartasidagi yurak belgisini bosing.',
            'content_ru': '1. Как искать книги?\nЧерез поиск и фильтры жанров на странице каталога.\n\n2. Как добавить в избранное?\nВойдите в систему и нажмите на значок сердца на карточке книги.',
            'content_en': '1. How can I search books?\nUse search and genre filters on the catalog page.\n\n2. How can I add a book to favorites?\nSign in and press the heart icon on the book card.',
        },
        {
            'key': 'terms',
            'title_uz': 'Foydalanish shartlari',
            'title_ru': 'Условия использования',
            'title_en': 'Terms of Use',
            'description_uz': 'Virtual kutubxonadan foydalanish qoidalari.',
            'description_ru': 'Правила использования виртуальной библиотеки.',
            'description_en': 'Rules for using the virtual library.',
            'content_uz': 'Foydalanuvchi elektron resurslardan faqat ta’limiy maqsadlarda foydalanishi kerak. Mualliflik huquqlariga rioya qilish majburiy.',
            'content_ru': 'Пользователь должен использовать электронные ресурсы только в образовательных целях. Соблюдение авторских прав обязательно.',
            'content_en': 'Users must use electronic resources for educational purposes only. Copyright compliance is required.',
        },
        {
            'key': 'privacy',
            'title_uz': 'Maxfiylik siyosati',
            'title_ru': 'Политика конфиденциальности',
            'title_en': 'Privacy Policy',
            'description_uz': 'Foydalanuvchi ma’lumotlarini saqlash va himoya qilish tartibi.',
            'description_ru': 'Порядок хранения и защиты пользовательских данных.',
            'description_en': 'How user data is stored and protected.',
            'content_uz': 'Tizim foydalanuvchi ma’lumotlarini faqat kutubxona xizmatlarini ko‘rsatish uchun ishlatadi va uchinchi shaxslarga asossiz uzatmaydi.',
            'content_ru': 'Система использует данные пользователя только для предоставления библиотечных услуг и не передает их третьим лицам без оснований.',
            'content_en': 'The system uses user data only to provide library services and does not share it with third parties without a valid basis.',
        },
        {
            'key': 'support',
            'title_uz': "Qo'llab-quvvatlash",
            'title_ru': 'Поддержка',
            'title_en': 'Support',
            'description_uz': 'Texnik yordam va foydalanuvchilarni qo‘llab-quvvatlash.',
            'description_ru': 'Техническая помощь и поддержка пользователей.',
            'description_en': 'Technical help and user support.',
            'content_uz': 'Texnik muammo yuzaga kelsa, admin panelda ko‘rsatilgan aloqa ma’lumotlari orqali murojaat qiling.',
            'content_ru': 'При технических проблемах обратитесь по контактам, указанным в админ-панели.',
            'content_en': 'For technical issues, use the contact details configured in the admin panel.',
        },
    ]
    for item in defaults:
        SitePageContent.objects.get_or_create(key=item['key'], defaults=item)


class Migration(migrations.Migration):
    dependencies = [
        ('catalog', '0004_favoritebook'),
    ]

    operations = [
        migrations.CreateModel(
            name='SitePageContent',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('key', models.CharField(choices=[('contact', "Bog'lanish"), ('faq', "Ko'p beriladigan savollar"), ('terms', 'Foydalanish shartlari'), ('privacy', 'Maxfiylik siyosati'), ('support', "Qo'llab-quvvatlash")], max_length=30, unique=True)),
                ('title_uz', models.CharField(max_length=255)),
                ('title_ru', models.CharField(max_length=255)),
                ('title_en', models.CharField(max_length=255)),
                ('description_uz', models.TextField(blank=True, default='')),
                ('description_ru', models.TextField(blank=True, default='')),
                ('description_en', models.TextField(blank=True, default='')),
                ('content_uz', models.TextField(blank=True, default='')),
                ('content_ru', models.TextField(blank=True, default='')),
                ('content_en', models.TextField(blank=True, default='')),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'ordering': ['key'], 'verbose_name': 'Site page content', 'verbose_name_plural': 'Site page contents'},
        ),
        migrations.RunPython(create_default_pages, migrations.RunPython.noop),
    ]
