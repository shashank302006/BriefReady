def verification_agent(state):
    message = state["request_text"]
    good_points = []
    good_ids=[]

    for point in state["points"]:
        quote = point["quote"]
        if point["label"]=="missing":
            good_points.append(point)
            good_ids.append(point["id"])
        elif quote and quote in message:
            good_points.append(point)
            good_ids.append(point["id"])

    good_deliverables=[]
    for item in state["deliverables"]:
        if item["point_id"] in good_ids:
            good_deliverables.append(item)


    good_questions=[]
    for item in state["questions"]:
        if item["point_id"] in good_ids:
            good_questions.append(item)

    return {
        "points": good_points,
        "deliverables":  good_deliverables,
        "questions": good_questions,
    }        
        
