from rest_framework.pagination import PageNumberPagination


class StandardPagination(PageNumberPagination):
    """Page number pagination that lets the client pick the page size.

    The admin panel offers 12/24/48 (and 10/20/50, 20/50/100) items per page,
    which only works when ``page_size`` is accepted as a query parameter.
    """

    page_size_query_param = 'page_size'
    max_page_size = 500
