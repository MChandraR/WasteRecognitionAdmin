export default interface ModelEvaluationResponse{
    _id? : string,
    accuracy : Array<number>,
    error_rate : Array<number>,
    recall : Array<number>,
    precision : Array<number>,
    f1_score : Array<number>,
    confusion_matrix : Array<Array<number>>
    loss : number,
    created_at? : number,
}