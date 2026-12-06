# Task 30: Online Exam System
# Create a quiz containing multiple questions. Check answers, maintain
# the score, calculate percentage, and display the final result.

score = 0
total_questions = 3

print("Question 1: What is the output of 2 + 3?")
print("A. 4")
print("B. 5")
print("C. 6")
print("D. 7")
answer1 = input("Enter answer: ")
if answer1 == "B":
    score += 1

print()
print("Question 2: Which keyword is used for a condition?")
print("A. loop")
print("B. check")
print("C. if")
print("D. condition")
answer2 = input("Enter answer: ")
if answer2 == "C":
    score += 1

print()
print("Question 3: Which data type stores True/False?")
print("A. int")
print("B. str")
print("C. float")
print("D. bool")
answer3 = input("Enter answer: ")
if answer3 == "D":
    score += 1

wrong_answers = total_questions - score
percentage = (score / total_questions) * 100

print()
print("Correct answers:", score)
print("Wrong answers:", wrong_answers)
print("Score:", score, "/", total_questions)
print("Percentage:", percentage)

if percentage >= 80:
    result = "Excellent"
elif percentage >= 60:
    result = "Good"
elif percentage >= 40:
    result = "Average"
else:
    result = "Poor"
print("Result:", result)
