{
	"info": {
		"_postman_id": "8d656676-912d-4d72-a8a8-1b0ea934b1a4",
		"name": "CrowdReply API - Clients",
		"schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
		"_exporter_id": "16642501"
	},
	"item": [
		{
			"name": "Create Thread Posting Task",
			"request": {
				"auth": {
					"type": "noauth"
				},
				"method": "POST",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"body": {
					"mode": "raw",
					"raw": "{\n    \"taskData\": {\n        \"taskType\": \"post\", // required, should be \"post\" only\n        \"type\": \"RedditPostTask\", // required, should be \"RedditPostTask\" only\n        \"platform\": \"reddit\", // required, should be \"reddit\" only\n        \"project\": \"projectId\", // required\n        \"content\": \"Content - Plain text or markdown format only\", // required\n        \"subredditUrl\": \"https://www.reddit.com/r/CRM/\", // required, should be a correct subreddit URL\n        \"postTitle\": \"Post title\", // required\n        \"flair\": \"flair text\" // optional\n    },\n\n    // initialUpvotesOrder is optional and is needed if you want to send upvotes when the post/thread is published\n    \"initialUpvotesOrder\": {\n        \"delivery\": {\n            \"upvotesPerInterval\": 3,\n            \"intervalUnit\": \"2_minutes\" // intervalUnit can be one these options only - (\"minute\" | \"day\" | \"6_minutes\" | \"2_minutes\")\n        }, // Delivery speed, in this example, 3 upvotes to send every 2 minutes \n        \"quantity\": 10, // total number of upvotes to send\n        \"triggerAt\": \"2025-06-11T00:00:00\" // optional OR Future Date, if left out, it will send upvotes immediately after the comment has been published\n    },\n    \n    // scheduleAt is optional and it should be a valid date string (YYYY-MM-DDT00:00:00)\n    \"scheduleAt\": \"2025-06-10T00:00:00\"\n}",
					"options": {
						"raw": {
							"language": "json"
						}
					}
				},
				"url": {
					"raw": "{{base_url}}/tasks",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"tasks"
					]
				},
				"description": "Create Thread Posting Task\n\nIn body, **taskType** should be \"post\" and **type** should be \"RedditPostTask\"\n\nPlease look at Body component to see which fields are required and optional\n\nYou can schedule the thread to be posted at a later date by passing **scheduleAt** param which should be a valid **Date** string"
			},
			"response": []
		},
		{
			"name": "Create Comment Task",
			"request": {
				"auth": {
					"type": "noauth"
				},
				"method": "POST",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"body": {
					"mode": "raw",
					"raw": "{\n    \"taskData\": {\n        \"taskType\": \"comment\", // required, should be \"comment\" only\n        \"type\": \"RedditCommentTask\", // required, should be \"RedditCommentTask\" only\n        \"platform\": \"reddit\", // required, should be \"reddit\" only\n        \"project\": \"projectId\", // required\n        \"content\": \"Content - Plain text or markdown format only\", // required\n        \"threadUrl\": \"https://www.reddit.com/r/smarthome/comments/16nymul/whats_the_best_doorbell_camera/\" // required and threadUrl should be a correct reddit thread/post URL\n    },\n\n    // scheduleAt is optional and it should be a valid date string (YYYY-MM-DDT00:00:00)\n    \"scheduleAt\": \"2025-06-10T00:00:00\",\n\n    // initialUpvotesOrder is optional and is needed if you want to send upvotes when the comment is published\n    \"initialUpvotesOrder\": {\n        \"delivery\": 2, // Delivery speed - Can be one of these options only - 1,2,3,4 (no. of upvotes delivery per day), so in this example, 2 upvotes every day\n        \"quantity\": 10, // total number of upvotes to send\n        \"triggerAt\": \"2025-06-11T00:00:00\" // optional OR Future Date, if left out, it will send upvotes immediately after the comment has been published\n    },\n\n    // The `shouldAssignOP` flag is optional and is only applicable for tasks of type `RedditCommentTask` or `RedditReplyTask`.\n    // \n    // - For `RedditCommentTask`: If `shouldAssignOP` is true, the task should be assigned to the original poster (OP) of the post/thread.\n    //\n    // This flag helps automate task assignment based on the context of the post or comment thread.\n    \"shouldAssignOP\": true\n}",
					"options": {
						"raw": {
							"language": "json"
						}
					}
				},
				"url": {
					"raw": "{{base_url}}/tasks",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"tasks"
					]
				},
				"description": "Create Comment Task\n\nIn body, **taskType** should be \"comment\" and **type** should be \"RedditCommentTask\"\n\nPlease look at Body component to see which fields are required and optional\n\nYou can also pass **initialUpvotesOrder** object in the req body\n\nYou can schedule the comment to be posted at a later date by passing **scheduleAt** param which should be a valid **Date** string\n\nYou can also use **shouldAssignOP,** please see the body to see why it should be used"
			},
			"response": []
		},
		{
			"name": "Create Reply Task",
			"request": {
				"auth": {
					"type": "noauth"
				},
				"method": "POST",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"body": {
					"mode": "raw",
					"raw": "{\n    \"taskData\": {\n        \"taskType\": \"reply\", // required, should be \"reply\" only\n        \"type\": \"RedditReplyTask\", // required, should be \"RedditReplyTask\" only\n        \"platform\": \"reddit\", // required, should be \"reddit\" only\n        \"project\": \"projectId\", // required\n        \"content\": \"Content - Plain text or markdown format only\", // required\n        \"threadUrl\": \"https://www.reddit.com/r/smarthome/comments/16nymul/comment/lo4oghi/\" // required and threadUrl should be a correct reddit comment URL\n    },\n\n    // scheduleAt is optional and it should be a valid date string (YYYY-MM-DDT00:00:00)\n    \"scheduleAt\": \"2025-06-10T00:00:00\",\n\n    // The `shouldAssignOP` flag is optional and is only applicable for tasks of type `RedditCommentTask` or `RedditReplyTask`.\n    // If `shouldAssignOP` is true, the task should be assigned to the original poster (OP) of the post/thread.\n    // This flag helps automate task assignment based on the context of the post or comment thread.\n    // Only one of shouldAssignOP or shouldAssignOriginalCommenter can be set as true\n    \"shouldAssignOP\": true,\n\n    // The `shouldAssignOriginalCommenter` flag is optional and is only applicable for tasks of type `RedditReplyTask`.\n    // If `shouldAssignOriginalCommenter` is true, the task should be assigned to the original commenter of the parent comment.\n    // This flag helps automate task assignment based on the context of the post or comment thread.\n    \"shouldAssignOriginalCommenter\": true\n}",
					"options": {
						"raw": {
							"language": "json"
						}
					}
				},
				"url": {
					"raw": "{{base_url}}/tasks",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"tasks"
					]
				},
				"description": "Create Reply Task\n\nIn body, **taskType** should be \"reply\" and **type** should be \"RedditReplyTask\"\n\nPlease look at Body component to see which fields are required and optional\n\nYou can schedule the reply to be posted at a later date by passing **scheduleAt** param which should be a valid **Date** string\n\nYou can also use **shouldAssignOP** or **shouldAssignOriginalCommenter,** please see the body to see why it should be used\n\nOnly one of **shouldAssignOP** or **shouldAssignOriginalCommenter** can be set as true"
			},
			"response": []
		},
		{
			"name": "Cancel Task",
			"request": {
				"auth": {
					"type": "noauth"
				},
				"method": "PUT",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"url": {
					"raw": "{{base_url}}/tasks/:taskId/cancel-task",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"tasks",
						":taskId",
						"cancel-task"
					],
					"variable": [
						{
							"key": "taskId",
							"value": ""
						}
					]
				},
				"description": "Cancel (Post | Comment | Reply) Task"
			},
			"response": []
		},
		{
			"name": "Cancel Task Group",
			"request": {
				"auth": {
					"type": "noauth"
				},
				"method": "PUT",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"url": {
					"raw": "{{base_url}}/taskgroup/:taskGroupId/cancel-task",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"taskgroup",
						":taskGroupId",
						"cancel-task"
					],
					"variable": [
						{
							"key": "taskGroupId",
							"value": ""
						}
					]
				},
				"description": "Cancel (Post | Comment | Reply) Task"
			},
			"response": []
		},
		{
			"name": "Get Task",
			"request": {
				"auth": {
					"type": "noauth"
				},
				"method": "GET",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"url": {
					"raw": "{{base_url}}/tasks/:taskId",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"tasks",
						":taskId"
					],
					"variable": [
						{
							"key": "taskId",
							"value": ""
						}
					]
				}
			},
			"response": []
		},
		{
			"name": "Get Tasks",
			"request": {
				"auth": {
					"type": "noauth"
				},
				"method": "GET",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"url": {
					"raw": "{{base_url}}/tasks?filters[type]=RedditCommentTask&filters[search]=&filters[status]=all&filters[project]=all&filters[dateFrom]=&filters[dateTo]=&filters[upvotesFrom]=&filters[upvotesTo]=&filters[rankFrom]=&filters[rankTo]=&pageNum=1",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"tasks"
					],
					"query": [
						{
							"key": "filters[type]",
							"value": "RedditCommentTask"
						},
						{
							"key": "filters[search]",
							"value": ""
						},
						{
							"key": "filters[status]",
							"value": "all"
						},
						{
							"key": "filters[project]",
							"value": "all"
						},
						{
							"key": "filters[dateFrom]",
							"value": ""
						},
						{
							"key": "filters[dateTo]",
							"value": ""
						},
						{
							"key": "filters[upvotesFrom]",
							"value": ""
						},
						{
							"key": "filters[upvotesTo]",
							"value": ""
						},
						{
							"key": "filters[rankFrom]",
							"value": ""
						},
						{
							"key": "filters[rankTo]",
							"value": ""
						},
						{
							"key": "pageNum",
							"value": "1"
						}
					]
				},
				"description": "``` javascript\nclass TaskTrackingListFilters {\n  type?: \"all\" | \"RedditPostTask\" | \"RedditCommentTask\" | \"RedditReplyTask\";\n  search?: string;\n  status?: \n'all' | \"assigned\" | \"assignment-pending\" | \"submitted\" | \n\"published\" | \"user-deleted\" | \"automoderation-removed\" | \n\"mod-removed\" | \"main-comment-removed-deleted\" | \n\"thread-archived-locked\" | \"cancelled\" | \"awaiting-approval\" | \"views-screenshot-pending\";\n  project?: string;\n  dateFrom?: string;\n  dateTo?: string;\n  upvotesFrom?: string;\n  upvotesTo?: string;\n  rankFrom?: string;\n  rankTo?: string;\n}\n\n ```"
			},
			"response": []
		},
		{
			"name": "Get Projects",
			"request": {
				"method": "GET",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"url": {
					"raw": "{{base_url}}/projects",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"projects"
					]
				}
			},
			"response": []
		},
		{
			"name": "Get API and Webhook Details",
			"request": {
				"method": "GET",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"url": {
					"raw": "{{base_url}}/api-webhook-details",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"api-webhook-details"
					]
				}
			},
			"response": []
		},
		{
			"name": "Webhooks Feature",
			"request": {
				"method": "GET",
				"header": [],
				"url": {
					"raw": ""
				},
				"description": "1. Set your Webhook URL\n    \n2. Test the Webhook URL\n    \n3. Whenever a **RedditCommentTask OR RedditReplyTask** status gets **published** OR **mod-removed** OR **main-comment-removed-deleted** OR **thread-archived-locked** OR **cancelled** OR **user-deleted**, you will receive a webhook notification containing the task body\n    \n4. Whenever a **RedditPostTask** status gets **published** OR **mod-removed** OR **views-screenshot-pending** OR **cancelled**, you will receive a webhook notification containing the task body  \n    \\----  \n    Sample body received in webhook:\n    \n\n``` json\n{\n  \"_id\": \"taskId\",\n  \"threadUrl\": \"https://www.reddit.com/r/30PlusSkinCare/comments/1lwzbq2/how_to_get_rid_of_loose_skin/\",\n  \"taskType\": \"comment\",\n  \"client\": \"id\",\n  \"project\": {\n    \"_id\": \"projectId\",\n    \"name\": \"Test\",\n    \"owner\": \"id\",\n    \"createdAt\": \"2025-03-10T13:05:54.213Z\",\n    \"updatedAt\": \"2025-03-10T13:05:54.213Z\",\n    \"__v\": 0\n  },\n  \"platform\": \"reddit\",\n  \"status\": \"published\",\n  \"content\": \"Stay consistent with strength training and hydration. skin takes time to tighten up\",\n  \"clientPrice\": 5,\n  \"taskSubmission\": [\n    {\n      \"createdAt\": \"2025-07-12T18:53:26.261Z\",\n      \"screenshotProofUrl\": \"tasks/6870ef471c2b072afc25f50b/6a73be14-6e27-4e35-95eb-070d5a2f1df0.jpeg\",\n      \"submissionUrl\": \"https://www.reddit.com/r/30PlusSkinCare/comments/1lwzbq2/comment/n2rt4ar\",\n      \"randomCommentsSubmission\": null\n    }\n  ],\n  \"type\": \"RedditCommentTask\",\n  \"createdAt\": \"2025-07-11T11:02:31.865Z\",\n  \"updatedAt\": \"2025-07-12T18:55:01.528Z\",\n  \"__v\": 0,\n  \"assignedAt\": \"2025-07-11T21:30:02.504Z\",\n  \"assignmentDeadline\": \"2025-07-12T03:30:02.504Z\",\n  \"latestCommentDetails\": {\n    \"subreddit\": \"30PlusSkinCare\",\n    \"author\": \"KRYPTON5762\",\n    \"body\": \"Stay consistent with strength training and hydration. skin takes time to tighten up\",\n    \"score\": 1,\n    \"permalink\": \"/r/30PlusSkinCare/comments/1lwzbq2/how_to_get_rid_of_loose_skin/n2rt4ar/\",\n    \"rank\": 32,\n    \"parent_id\": \"t3_1lwzbq2\",\n    \"kind\": \"top-level-comment\",\n    \"author_is_blocked\": false,\n    \"created_utc\": \"1752346371\",\n    \"edited\": null,\n    \"banned_by\": null,\n    \"removal_reason\": null,\n    \"collapsed_reason_code\": null,\n    \"mod_reason_by\": null,\n    \"mod_reason_title\": null,\n    \"topLevelCommentUpvotes\": 14,\n    \"updatedAt\": \"2025-07-12T18:53:26.261Z\"\n  },\n  \"publishedAt\": \"2025-07-12T18:55:01.533Z\"\n}\n\n ```"
			},
			"response": []
		},
		{
			"name": "Get Remaining Balance",
			"request": {
				"method": "GET",
				"header": [
					{
						"key": "x-api-key",
						"value": "{{x_api_key}}",
						"type": "text"
					}
				],
				"url": {
					"raw": "{{base_url}}/billing/balance",
					"host": [
						"{{base_url}}"
					],
					"path": [
						"billing",
						"balance"
					]
				}
			},
			"response": []
		}
	],
	"event": [
		{
			"listen": "prerequest",
			"script": {
				"type": "text/javascript",
				"packages": {},
				"exec": [
					""
				]
			}
		},
		{
			"listen": "test",
			"script": {
				"type": "text/javascript",
				"packages": {},
				"exec": [
					""
				]
			}
		}
	],
	"variable": [
		{
			"key": "base_url",
			"value": "https://crowdreply.io/api"
		},
		{
			"key": "x_api_key",
			"value": "123"
		}
	]
}