def verification_agent(state):
    message = state["request_text"]
    good_points = []
    good_id=[]

    for point in state["points"]:
        quote = point["quote"]
        if point["label"]=="missing":
            good_points.append(point)
            good_ids.append(point["id"])
        elif quote and quote in message:
            good_points.append(point)
            good_ids.append(point["id"])
