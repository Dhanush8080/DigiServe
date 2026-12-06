# Task 27: Bank Loan Eligibility
# Take age, monthly salary, and credit score. Eligibility requires
# Age >= 21 AND Salary >= Rs.30000 AND Credit Score >= 700.
# Display eligibility and the basic requirement(s) not satisfied.

age = int(input("Enter your age: "))
salary = float(input("Enter your monthly salary: "))
credit_score = float(input("Enter your credit score: "))

if age >= 21 and salary >= 30000 and credit_score >= 700:
    print("Eligible for Loan")
else:
    print("Not Eligible for Loan")
    if age < 21:
        print("Requirement not satisfied: Age must be at least 21")
    if salary < 30000:
        print("Requirement not satisfied: Salary must be at least 30000")
    if credit_score < 700:
        print("Requirement not satisfied: Credit Score must be at least 700")
