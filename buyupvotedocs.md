Dashboard - API
Try our new partner websiteRapidWorkers

API Documentation
Dashboard
API Documentation
This documentation provides details on how to interact with the upvote and custom comment API endpoints.

Endpoints Overview
1. Submit Upvote Order

2. Upvote Order Status

3. Cancel Upvote Order

4. Submit Comment Order

5. Comment Order Status

Your API Key:
********************

Submit Upvote Order Endpoint
Submit an upvote or downvote order for a Reddit post or comment.

POST https://api.buyupvotes.io/upvote_order/submit/
Request Body Parameters:
Parameter	Type	Required	Description
link	str	yes	The URL of the Reddit post or comment to receive upvotes/downvotes
quantity	int	yes	The number of upvotes/downvotes to deliver. Must be between 1 and 500
service	int	yes	The type of service:
1: Post upvotes
2: Post downvotes
3: Comment upvotes
4: Comment downvotes
speed	int	yes	The speed of delivery is per hour and must be one of: 12, 30, 60, 120, 180, 240, 300
12: 1 vote/6 minutes
30: 1 vote/2 minutes
60: 1 vote/minute
120: 2 votes/minute
180: 3 votes/minute
240: 4 votes/minute
300: 5 votes/minute
Validations:
link: Must be a Reddit link copied on a desktop device (no mobile links)
quantity: Must be an integer between 1 and 500
service: Must be an integer and one of 1, 2, 3, or 4
speed: Must be an number and one of 12, 30, 60, 120, 180, 240, or 300
Example Request:
url = 'https://api.buyupvotes.io/upvote_order/submit/'

headers = {
    'Content-Type': 'application/json',
    'X-API-Key': 'your_api_key_here'
}

data = {
    'link': '<valid Reddit link>',
    'quantity': 5,
    'service': 1,
    'speed': 180,
}

response = requests.post(url, headers=headers, json=data)

if response.status_code == 200:
    print('Order submitted:', response.json())
else:
    print('Error:', response.json()['message'])
Successful Response:
{
    "message": "Order submitted successfully",
    "order_number": "1891780"
}
Get Upvote Order Status Endpoint
Retrieve the status of a submitted upvote/downvote order.

Endpoint:
POST https://api.buyupvotes.io/upvote_order/status/
Request Body Parameters:
Parameter	Type	Required	Description
order_number	str	yes	The order number of the upvote order
Example Request:
url = 'https://api.buyupvotes.io/upvote_order/status/'

headers = {
    'Content-Type': 'application/json',
    'X-API-Key': 'your_api_key_here'
}

data = {
    'order_number': '1891780',
}

response = requests.post(url, headers=headers, json=data)

if response.status_code == 200:
    print('Order status:', response.json())
else:
    print('Error:', response.json()['message'])
Successful Response:
{
    "order_number": "1891780",
    "service": "Post upvotes",
    "status": "Completed",
    "vote_quantity": 5,
    "votes_delivered": 5
}
Cancel Upvote Order Endpoint
Cancel an upvote/downvote order that is in progress. Only orders with 'In progress' status can be canceled.

Endpoint:
POST https://api.buyupvotes.io/upvote_order/cancel/
Request Body Parameters:
Parameter	Type	Required	Description
order_number	str	yes	The order number of the upvote order
Example Request:
url = 'https://api.buyupvotes.io/upvote_order/cancel/'

headers = {
    'Content-Type': 'application/json',
    'X-API-Key': 'your_api_key_here'
}

data = {
    'order_number': '1891780',
}

response = requests.post(url, headers=headers, json=data)

if response.status_code == 200:
    print(response.json()['message'])
else:
    print('Error:', response.json()['message'])
Successful Response:
{
    "message": "Order canceled successfully"
}
Submit Comment Order Endpoint
Submit an order to make a comment on a Reddit post or to reply to another comment.

Endpoint:
POST https://api.buyupvotes.io/comment_order/submit/
Request Body Parameters:
Parameter	Type	Required	Description
link	str	yes	The Reddit post or comment URL where the comment should be posted
content	str	yes	The content of the comment
Links can be inserted in the following format: [link text](https://yourlink.com)
To make a new line in the comment, include the text: [newline]
Validations:
link: Must be a Reddit link copied on a desktop device (no mobile links)
content: Is required
Example Request:
url = 'https://api.buyupvotes.io/comment_order/submit/'

headers = {
    'Content-Type': 'application/json',
    'X-API-Key': 'your_api_key_here'
}

data = {
    'link': '<valid Reddit link>',
    'content': 'The text of the comment',
}

response = requests.post(url, headers=headers, json=data)

if response.status_code == 200:
    print('Comment order submitted:', response.json())
else:
    print('Error:', response.json()['message'])
Successful Response:
{
    "message": "Comment order submitted successfully",
    "order_number": "1891780"
}
Get Comment Order Status Endpoint
Retrieve the status of a submitted comment order.

Endpoint:
POST https://api.buyupvotes.io/comment_order/status/
Request Body Parameters:
Parameter	Type	Required	Description
order_number	str	yes	The order number of the comment order
Example Request:
url = 'https://api.buyupvotes.io/comment_order/status/'

headers = {
    'Content-Type': 'application/json',
    'X-API-Key': 'your_api_key_here'
}

data = {
    'order_number': '1891783',
}

response = requests.post(url, headers=headers, json=data)

if response.status_code == 200:
    print('Comment order status:', response.json())
else:
    print('Error:', response.json()['message'])
Successful Response:
{
    "order_number": "1891783",
    "status": "Completed"
}